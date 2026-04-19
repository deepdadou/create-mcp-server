#!/usr/bin/env node
/**
 * File System MCP Server Example
 *
 * Provides file operations as MCP tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile, writeFile, readdir, stat, mkdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const server = new McpServer({
  name: "filesystem",
  version: "1.0.0",
  instructions: "File system MCP server. Set ROOT_DIR env var to restrict access.",
});

const ROOT_DIR = process.env.ROOT_DIR || process.cwd();

function safePath(path: string): string {
  const full = resolve(ROOT_DIR, path);
  if (!full.startsWith(ROOT_DIR)) {
    throw new Error("Path traversal detected");
  }
  return full;
}

server.tool("read_file", "Read file contents", {
  path: z.string().describe("Relative path to file"),
}, async ({ path }) => {
  try {
    const content = await readFile(safePath(path), "utf-8");
    return { content: [{ type: "text", text: content }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("write_file", "Write content to file", {
  path: z.string(),
  content: z.string(),
}, async ({ path, content }) => {
  try {
    await writeFile(safePath(path), content, "utf-8");
    return { content: [{ type: "text", text: `Written to ${path}` }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("list_dir", "List directory contents", {
  path: z.string().optional().default("."),
}, async ({ path }) => {
  try {
    const entries = await readdir(safePath(path || "."), { withFileTypes: true });
    const items = entries.map(e => `${e.isDirectory() ? "📁" : "📄"} ${e.name}`).join("\n");
    return { content: [{ type: "text", text: items || "(empty)" }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("file_info", "Get file/directory info", {
  path: z.string(),
}, async ({ path }) => {
  try {
    const s = await stat(safePath(path));
    const info = {
      path,
      type: s.isDirectory() ? "directory" : "file",
      size: s.size,
      modified: s.mtime.toISOString(),
      created: s.birthtime.toISOString(),
    };
    return { content: [{ type: "text", text: JSON.stringify(info, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("create_dir", "Create directory", {
  path: z.string(),
}, async ({ path }) => {
  try {
    await mkdir(safePath(path), { recursive: true });
    return { content: [{ type: "text", text: `Created directory ${path}` }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("delete_file", "Delete file", {
  path: z.string(),
}, async ({ path }) => {
  try {
    await unlink(safePath(path));
    return { content: [{ type: "text", text: `Deleted ${path}` }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

// Resource for listing root
server.resource("root", "file://root", {
  description: "Root directory listing",
}, async (uri) => {
  const entries = await readdir(ROOT_DIR, { withFileTypes: true });
  const listing = entries.map(e => `${e.isDirectory() ? "📁" : "📄"} ${e.name}`).join("\n");
  return {
    contents: [{ uri: uri.href, text: listing }],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
