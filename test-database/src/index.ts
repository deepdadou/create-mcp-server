#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "test-database",
  version: "1.0.0",
});

// Demo in-memory DB
const db: Record<string, Array<Record<string, unknown>>> = {
  users: [{ id: 1, name: "Alice", email: "alice@example.com" }, { id: 2, name: "Bob", email: "bob@example.com" }],
  products: [{ id: 1, name: "Widget", price: 9.99 }, { id: 2, name: "Gadget", price: 19.99 }],
};

server.tool("list_tables", "List all tables", {},
  async () => ({ content: [{ type: "text", text: JSON.stringify(Object.keys(db), null, 2) }] }));

server.tool("describe_table", "Get table schema", { table: z.string() },
  async ({ table }) => {
    const data = db[table];
    if (!data) return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
    const schema = data[0] ? Object.keys(data[0]) : [];
    return { content: [{ type: "text", text: JSON.stringify(schema, null, 2) }] };
  });

server.tool("query", "Query table", { table: z.string(), limit: z.number().optional() },
  async ({ table, limit }) => {
    const data = db[table];
    if (!data) return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data.slice(0, limit || 100), null, 2) }] };
  });

server.tool("insert", "Insert into table", { table: z.string(), data: z.record(z.unknown()) },
  async ({ table, data }) => {
    if (!db[table]) return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
    db[table].push(data);
    return { content: [{ type: "text", text: `Inserted into ${table}` }] };
  });

server.tool("create_table", "Create new table", { name: z.string() },
  async ({ name }) => {
    if (db[name]) return { content: [{ type: "text", text: `Table '${name}' already exists` }], isError: true };
    db[name] = [];
    return { content: [{ type: "text", text: `Created table ${name}` }] };
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
