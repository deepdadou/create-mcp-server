#!/usr/bin/env node
/**
 * Database MCP Server Example
 *
 * Provides database operations as MCP tools.
 * Demo uses in-memory storage. Replace with real DB in production.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "database",
  version: "1.0.0",
  instructions: "Database MCP server. Demo uses in-memory storage. For production, connect to PostgreSQL, MySQL, or SQLite.",
});

// Demo in-memory database
// In production, use: pg, mysql2, sqlite3, etc.
const db: Record<string, Array<Record<string, unknown>>> = {
  users: [
    { id: 1, name: "Alice", email: "alice@example.com", role: "admin", created: "2024-01-01" },
    { id: 2, name: "Bob", email: "bob@example.com", role: "user", created: "2024-01-15" },
    { id: 3, name: "Charlie", email: "charlie@example.com", role: "user", created: "2024-02-01" },
  ],
  products: [
    { id: 1, name: "Widget", price: 9.99, stock: 100, category: "electronics" },
    { id: 2, name: "Gadget", price: 19.99, stock: 50, category: "electronics" },
    { id: 3, name: "Gizmo", price: 29.99, stock: 25, category: "electronics" },
  ],
  orders: [
    { id: 1, user_id: 1, product_id: 1, quantity: 2, total: 19.98, status: "completed" },
    { id: 2, user_id: 2, product_id: 2, quantity: 1, total: 19.99, status: "pending" },
  ],
};

// Helper to get next ID
function getNextId(table: string): number {
  const rows = db[table] || [];
  if (rows.length === 0) return 1;
  return Math.max(...rows.map(r => (r.id as number) || 0)) + 1;
}

server.tool("list_tables", "List all tables in the database", {}, async () => {
  const tables = Object.keys(db).map(name => ({
    name,
    rows: db[name].length,
  }));
  return { content: [{ type: "text", text: JSON.stringify(tables, null, 2) }] };
});

server.tool("describe_table", "Get table schema/columns", {
  table: z.string(),
}, async ({ table }) => {
  const data = db[table];
  if (!data) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const schema = data[0] ? Object.keys(data[0]) : [];
  const types = schema.map(col => {
    const sample = data[0][col];
    return { column: col, type: typeof sample };
  });
  return { content: [{ type: "text", text: JSON.stringify(types, null, 2) }] };
});

server.tool("query", "Query rows from a table", {
  table: z.string(),
  limit: z.number().optional().default(100),
  offset: z.number().optional().default(0),
}, async ({ table, limit, offset }) => {
  const data = db[table];
  if (!data) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const rows = data.slice(offset, offset + limit);
  return { content: [{ type: "text", text: JSON.stringify(rows, null, 2) }] };
});

server.tool("find_by_id", "Find a row by ID", {
  table: z.string(),
  id: z.number(),
}, async ({ table, id }) => {
  const data = db[table];
  if (!data) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const row = data.find(r => r.id === id);
  if (!row) {
    return { content: [{ type: "text", text: `Row with id ${id} not found in '${table}'` }], isError: true };
  }
  return { content: [{ type: "text", text: JSON.stringify(row, null, 2) }] };
});

server.tool("insert", "Insert a new row into a table", {
  table: z.string(),
  data: z.record(z.unknown()),
}, async ({ table, data }) => {
  if (!db[table]) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const newRow = {
    id: getNextId(table),
    ...data,
  };
  db[table].push(newRow);
  return { content: [{ type: "text", text: JSON.stringify({ inserted: newRow, table }, null, 2) }] };
});

server.tool("update", "Update a row by ID", {
  table: z.string(),
  id: z.number(),
  data: z.record(z.unknown()),
}, async ({ table, id, data }) => {
  const rows = db[table];
  if (!rows) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const index = rows.findIndex(r => r.id === id);
  if (index === -1) {
    return { content: [{ type: "text", text: `Row with id ${id} not found` }], isError: true };
  }
  rows[index] = { ...rows[index], ...data, id };
  return { content: [{ type: "text", text: JSON.stringify({ updated: rows[index], table }, null, 2) }] };
});

server.tool("delete", "Delete a row by ID", {
  table: z.string(),
  id: z.number(),
}, async ({ table, id }) => {
  const rows = db[table];
  if (!rows) {
    return { content: [{ type: "text", text: `Table '${table}' not found` }], isError: true };
  }
  const index = rows.findIndex(r => r.id === id);
  if (index === -1) {
    return { content: [{ type: "text", text: `Row with id ${id} not found` }], isError: true };
  }
  const deleted = rows.splice(index, 1)[0];
  return { content: [{ type: "text", text: JSON.stringify({ deleted, table }, null, 2) }] }];
});

server.tool("create_table", "Create a new empty table", {
  name: z.string(),
}, async ({ name }) => {
  if (db[name]) {
    return { content: [{ type: "text", text: `Table '${name}' already exists` }], isError: true };
  }
  db[name] = [];
  return { content: [{ type: "text", text: `Created table '${name}'` }] };
});

server.tool("drop_table", "Drop/delete a table", {
  name: z.string(),
}, async ({ name }) => {
  if (!db[name]) {
    return { content: [{ type: "text", text: `Table '${name}' not found` }], isError: true };
  }
  delete db[name];
  return { content: [{ type: "text", text: `Dropped table '${name}'` }] };
});

// Resource for table list
server.resource("tables", "db://tables", {
  description: "List of all tables",
  mimeType: "application/json",
}, async (uri) => ({
  contents: [{
    uri: uri.href,
    text: JSON.stringify(Object.keys(db), null, 2),
  }],
}));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
