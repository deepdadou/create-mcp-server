#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "test-basic",
  version: "1.0.0",
});

server.tool(
  "hello",
  "Greet someone by name",
  { name: z.string().describe("Name to greet") },
  async ({ name }) => ({
    content: [{ type: "text", text: `Hello, ${name}! Welcome to test-basic.` }],
  })
);

server.resource(
  "info",
  "info://server",
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "application/json",
      text: JSON.stringify({ name: "test-basic", version: "1.0.0" }),
    }],
  })
);

server.prompt(
  "help",
  "Get help using this server",
  async () => ({
    messages: [{
      role: "user",
      content: { type: "text", text: "This server provides a greeting tool and server info." },
    }],
  })
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
