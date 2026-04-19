#!/usr/bin/env node
/**
 * Calculator MCP Server Example
 *
 * Provides arithmetic and math operations as MCP tools.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "calculator",
  version: "1.0.0",
  instructions: "Calculator MCP server. Use for arithmetic and math operations.",
});

// Basic arithmetic
server.tool("add", "Add two numbers", {
  a: z.number().describe("First number"),
  b: z.number().describe("Second number"),
}, async ({ a, b }) => ({
  content: [{ type: "text", text: String(a + b) }],
}));

server.tool("subtract", "Subtract b from a", {
  a: z.number(),
  b: z.number(),
}, async ({ a, b }) => ({
  content: [{ type: "text", text: String(a - b) }],
}));

server.tool("multiply", "Multiply two numbers", {
  a: z.number(),
  b: z.number(),
}, async ({ a, b }) => ({
  content: [{ type: "text", text: String(a * b) }],
}));

server.tool("divide", "Divide a by b", {
  a: z.number(),
  b: z.number(),
}, async ({ a, b }) => {
  if (b === 0) {
    return { content: [{ type: "text", text: "Error: Division by zero" }], isError: true };
  }
  return { content: [{ type: "text", text: String(a / b) }] };
});

// Advanced math
server.tool("power", "Raise base to exponent", {
  base: z.number(),
  exponent: z.number(),
}, async ({ base, exponent }) => ({
  content: [{ type: "text", text: String(Math.pow(base, exponent)) }],
}));

server.tool("sqrt", "Square root", {
  value: z.number(),
}, async ({ value }) => {
  if (value < 0) {
    return { content: [{ type: "text", text: "Error: Cannot calculate square root of negative number" }], isError: true };
  }
  return { content: [{ type: "text", text: String(Math.sqrt(value)) }] };
});

server.tool("percentage", "Calculate percentage", {
  value: z.number(),
  percent: z.number(),
}, async ({ value, percent }) => ({
  content: [{ type: "text", text: String((value * percent) / 100) }],
}));

server.tool("abs", "Absolute value", {
  value: z.number(),
}, async ({ value }) => ({
  content: [{ type: "text", text: String(Math.abs(value)) }],
}));

server.tool("round", "Round to nearest integer", {
  value: z.number(),
}, async ({ value }) => ({
  content: [{ type: "text", text: String(Math.round(value)) }],
}));

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
