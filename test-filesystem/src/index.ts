#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile, writeFile, readdir, stat, mkdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const server = new McpServer({
  name: "test-filesystem",
  version: "1.0.0",
});

const ROOT_DIR = process.env.ROOT_DIR || process.cwd();

server.tool("read_file", "Read file contents", { path: z.string() },
  async ({ path }) => {
    try {
      const content = await readFile(resolve(ROOT_DIR, path), "utf-8");
      return { content: [{ type: "text", text: content }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("write_file", "Write content to file", { path: z.string(), content: z.string() },
  async ({ path, content }) => {
    try {
      await writeFile(resolve(ROOT_DIR, path), content, "utf-8");
      return { content: [{ type: "text", text: `Written to ${path}` }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("list_dir", "List directory contents", { path: z.string().optional() },
  async ({ path }) => {
    try {
      const entries = await readdir(resolve(ROOT_DIR, path || "."), { withFileTypes: true });
      const items = entries.map(e => `${e.isDirectory() ? "📁" : "📄"} ${e.name}`).join("\n");
      return { content: [{ type: "text", text: items }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("file_info", "Get file info", { path: z.string() },
  async ({ path }) => {
    try {
      const s = await stat(resolve(ROOT_DIR, path));
      return { content: [{ type: "text", text: JSON.stringify({ path, type: s.isDirectory() ? "dir" : "file", size: s.size, modified: s.mtime }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("create_dir", "Create directory", { path: z.string() },
  async ({ path }) => {
    try {
      await mkdir(resolve(ROOT_DIR, path), { recursive: true });
      return { content: [{ type: "text", text: `Created ${path}` }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("delete_file", "Delete file", { path: z.string() },
  async ({ path }) => {
    try {
      await unlink(resolve(ROOT_DIR, path));
      return { content: [{ type: "text", text: `Deleted ${path}` }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
