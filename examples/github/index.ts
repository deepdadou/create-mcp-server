#!/usr/bin/env node
/**
 * GitHub MCP Server Example
 *
 * Provides GitHub API operations as MCP tools.
 * Set GITHUB_TOKEN env var for higher rate limits.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "github",
  version: "1.0.0",
  instructions: "GitHub MCP server. Set GITHUB_TOKEN env var for higher rate limits and private repo access.",
});

const GITHUB_API = "https://api.github.com";
const token = process.env.GITHUB_TOKEN;

const headers: Record<string, string> = {
  Accept: "application/vnd.github.v3+json",
  "User-Agent": "mcp-server-github/1.0.0",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function ghFetch(path: string, options?: { method?: string; body?: unknown }) {
  const res = await fetch(`${GITHUB_API}${path}`, {
    method: options?.method || "GET",
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API error: ${res.status} - ${text}`);
  }

  return res.json();
}

server.tool("repo_info", "Get repository information", {
  owner: z.string().describe("Repository owner (username or org)"),
  repo: z.string().describe("Repository name"),
}, async ({ owner, repo }) => {
  try {
    const data = await ghFetch(`/repos/${owner}/${repo}`);
    const result = {
      name: data.full_name,
      description: data.description,
      stars: data.stargazers_count,
      forks: data.forks_count,
      watchers: data.watchers_count,
      issues: data.open_issues_count,
      language: data.language,
      license: data.license?.name,
      topics: data.topics,
      homepage: data.homepage,
      created: data.created_at,
      updated: data.updated_at,
      size: `${(data.size / 1024).toFixed(2)} MB`,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("list_issues", "List repository issues", {
  owner: z.string(),
  repo: z.string(),
  state: z.enum(["open", "closed", "all"]).optional().default("open"),
  limit: z.number().optional().default(10),
}, async ({ owner, repo, state, limit }) => {
  try {
    const data = await ghFetch(`/repos/${owner}/${repo}/issues?state=${state}&per_page=${limit}&sort=updated`);
    const issues = data.map((issue: any) => ({
      number: issue.number,
      title: issue.title,
      state: issue.state,
      user: issue.user?.login,
      labels: issue.labels?.map((l: any) => l.name),
      created: issue.created_at,
      updated: issue.updated_at,
      comments: issue.comments,
    }));
    return { content: [{ type: "text", text: JSON.stringify(issues, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("user_info", "Get GitHub user information", {
  username: z.string(),
}, async ({ username }) => {
  try {
    const data = await ghFetch(`/users/${username}`);
    const result = {
      login: data.login,
      name: data.name,
      bio: data.bio,
      company: data.company,
      location: data.location,
      blog: data.blog,
      twitter: data.twitter_username,
      public_repos: data.public_repos,
      public_gists: data.public_gists,
      followers: data.followers,
      following: data.following,
      created: data.created_at,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("list_repos", "List user's public repositories", {
  username: z.string(),
  limit: z.number().optional().default(10),
  sort: z.enum(["created", "updated", "pushed", "full_name"]).optional().default("updated"),
}, async ({ username, limit, sort }) => {
  try {
    const data = await ghFetch(`/users/${username}/repos?per_page=${limit}&sort=${sort}`);
    const repos = data.map((repo: any) => ({
      name: repo.name,
      full_name: repo.full_name,
      description: repo.description,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      language: repo.language,
      is_fork: repo.fork,
      updated: repo.updated_at,
    }));
    return { content: [{ type: "text", text: JSON.stringify(repos, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("list_pull_requests", "List repository pull requests", {
  owner: z.string(),
  repo: z.string(),
  state: z.enum(["open", "closed", "all"]).optional().default("open"),
  limit: z.number().optional().default(10),
}, async ({ owner, repo, state, limit }) => {
  try {
    const data = await ghFetch(`/repos/${owner}/${repo}/pulls?state=${state}&per_page=${limit}&sort=updated`);
    const prs = data.map((pr: any) => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
      user: pr.user?.login,
      draft: pr.draft,
      mergeable: pr.mergeable,
      created: pr.created_at,
      updated: pr.updated_at,
    }));
    return { content: [{ type: "text", text: JSON.stringify(prs, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("search_repos", "Search GitHub repositories", {
  query: z.string().describe("Search query"),
  limit: z.number().optional().default(10),
}, async ({ query, limit }) => {
  try {
    const data = await ghFetch(`/search/repositories?q=${encodeURIComponent(query)}&per_page=${limit}`);
    const repos = data.items?.map((repo: any) => ({
      name: repo.full_name,
      description: repo.description,
      stars: repo.stargazers_count,
      language: repo.language,
      url: repo.html_url,
    }));
    return { content: [{ type: "text", text: JSON.stringify(repos, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
