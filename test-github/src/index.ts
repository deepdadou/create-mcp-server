#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "test-github",
  version: "1.0.0",
});

const headers: Record<string, string> = {
  Accept: "application/vnd.github.v3+json",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

async function gh(path: string) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  return res.json();
}

server.tool("repo_info", "Get repo info", { owner: z.string(), repo: z.string() },
  async ({ owner, repo }) => {
    try {
      const d = await gh(`/repos/${owner}/${repo}`);
      return { content: [{ type: "text", text: JSON.stringify({ name: d.full_name, stars: d.stargazers_count, forks: d.forks_count, issues: d.open_issues_count }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("list_issues", "List issues", { owner: z.string(), repo: z.string(), limit: z.number().optional() },
  async ({ owner, repo, limit }) => {
    try {
      const data = await gh(`/repos/${owner}/${repo}/issues?per_page=${limit || 10}`);
      return { content: [{ type: "text", text: JSON.stringify(data.map((i: any) => ({ number: i.number, title: i.title, state: i.state })), null, 2) }] }];
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("user_info", "Get user info", { username: z.string() },
  async ({ username }) => {
    try {
      const d = await gh(`/users/${username}`);
      return { content: [{ type: "text", text: JSON.stringify({ login: d.login, name: d.name, repos: d.public_repos, followers: d.followers }, null, 2) }] }];
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
