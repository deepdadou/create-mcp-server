#!/usr/bin/env node

/**
 * create-mcp-server CLI
 *
 * One command to scaffold a production-ready MCP Server project.
 *
 * Usage:
 *   npx create-mcp-server my-server
 *   npx create-mcp-server my-server --example calculator
 */

import { resolve } from 'node:path';
import { mkdir, writeFile, access, constants } from 'node:fs/promises';
import { readFileSync } from 'node:fs';

// Get directory of current file
const __dirname = resolve(__filename, '..');

const EXAMPLES = ['calculator', 'filesystem', 'weather', 'github', 'database'] as const;
type Example = (typeof EXAMPLES)[number];

function printBanner(): void {
  console.log(`
╔══════════════════════════════════════════════════╗
║                                                  ║
║       ⚡ create-mcp-server ⚡                     ║
║                                                  ║
║   One command to create an MCP Server            ║
║                                                  ║
╚══════════════════════════════════════════════════╝
`);
}

function printHelp(): void {
  printBanner();
  console.log(`
Usage:
  npx create-mcp-server <project-name> [options]

Arguments:
  <project-name>          Name of your MCP server project

Options:
  --example <name>        Start with an example (choices: ${EXAMPLES.join(', ')})
  -h, --help              Show this help message
  -v, --version           Show version

Examples:
  npx create-mcp-server my-server
  npx create-mcp-server my-server --example calculator
  npx create-mcp-server weather-api --example weather

After creating:
  cd <project-name>
  npm install
  npm run dev
`);
}

function printVersion(): void {
  const pkgPath = resolve(__dirname, '..', '..', 'package.json');
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    console.log(`create-mcp-server v${pkg.version}`);
  } catch {
    console.log('create-mcp-server (dev mode)');
  }
}

function validateProjectName(name: string): string | null {
  if (!name) return 'Project name is required.';
  if (!/^[a-zA-Z0-9@._-]+$/.test(name)) {
    return 'Project name can only contain letters, numbers, @, ., _, -.';
  }
  if (name.startsWith('.') || name.startsWith('-')) {
    return 'Project name cannot start with . or -.';
  }
  return null;
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function writeTemplateFile(
  targetDir: string,
  relativePath: string,
  content: string,
  replacements: Record<string, string>,
): Promise<void> {
  let result = content;
  for (const [key, value] of Object.entries(replacements)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }

  const fullPath = resolve(targetDir, relativePath);
  const dir = resolve(fullPath, '..');
  await mkdir(dir, { recursive: true });
  await writeFile(fullPath, result, 'utf-8');
}

// Base templates
const TEMPLATES: Record<string, () => string> = {
  'package.json': () => JSON.stringify({
    name: '{{projectName}}',
    version: '1.0.0',
    description: '{{description}}',
    type: 'module',
    main: 'dist/index.js',
    scripts: {
      build: 'tsc',
      dev: 'tsx src/index.ts',
      start: 'node dist/index.js',
      lint: 'tsc --noEmit',
    },
    dependencies: {
      '@modelcontextprotocol/sdk': '^1.12.0',
      'zod': '^3.25.0',
    },
    devDependencies: {
      '@types/node': '^22.0.0',
      'tsx': '^4.19.0',
      'typescript': '^5.7.0',
    },
  }, null, 2),

  'tsconfig.json': () => JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'Node16',
      moduleResolution: 'Node16',
      lib: ['ES2022'],
      outDir: './dist',
      rootDir: './src',
      declaration: true,
      sourceMap: true,
      strict: true,
      esModuleInterop: true,
      skipLibCheck: true,
      forceConsistentCasingInFileNames: true,
    },
    include: ['src/**/*'],
    exclude: ['node_modules', 'dist'],
  }, null, 2),

  'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "{{projectName}}",
  version: "1.0.0",
});

server.tool(
  "hello",
  "Greet someone by name",
  { name: z.string().describe("Name to greet") },
  async ({ name }) => ({
    content: [{ type: "text", text: \`Hello, \${name}! Welcome to {{projectName}}.\` }],
  })
);

server.resource(
  "info",
  "info://server",
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "application/json",
      text: JSON.stringify({ name: "{{projectName}}", version: "1.0.0" }),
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
`,

  '.gitignore': () => `node_modules/
dist/
*.tsbuildinfo
.env
.DS_Store
`,

  'README.md': () => `# {{projectName}}

{{description}}

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

## Build

\`\`\`bash
npm run build
npm start
\`\`\`

## Usage with Claude Desktop

Add to \`claude_desktop_config.json\`:

\`\`\`json
{
  "mcpServers": {
    "{{projectName}}": {
      "command": "node",
      "args": ["<path>/dist/index.js"]
    }
  }
}
\`\`\`

## License

MIT
`,
};

// Example templates
const EXAMPLE_TEMPLATES: Record<Example, Record<string, () => string>> = {
  calculator: {
    'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "{{projectName}}",
  version: "1.0.0",
});

server.tool("add", "Add two numbers", { a: z.number(), b: z.number() },
  async ({ a, b }) => ({ content: [{ type: "text", text: String(a + b) }] }));

server.tool("subtract", "Subtract b from a", { a: z.number(), b: z.number() },
  async ({ a, b }) => ({ content: [{ type: "text", text: String(a - b) }] }));

server.tool("multiply", "Multiply two numbers", { a: z.number(), b: z.number() },
  async ({ a, b }) => ({ content: [{ type: "text", text: String(a * b) }] }));

server.tool("divide", "Divide a by b", { a: z.number(), b: z.number() },
  async ({ a, b }) => {
    if (b === 0) return { content: [{ type: "text", text: "Error: Division by zero" }], isError: true };
    return { content: [{ type: "text", text: String(a / b) }] };
  });

server.tool("power", "Raise base to exponent", { base: z.number(), exponent: z.number() },
  async ({ base, exponent }) => ({ content: [{ type: "text", text: String(Math.pow(base, exponent)) }] }));

server.tool("sqrt", "Square root", { value: z.number() },
  async ({ value }) => {
    if (value < 0) return { content: [{ type: "text", text: "Error: Cannot sqrt negative" }], isError: true };
    return { content: [{ type: "text", text: String(Math.sqrt(value)) }] };
  });

server.tool("percentage", "Calculate percentage", { value: z.number(), percent: z.number() },
  async ({ value, percent }) => ({ content: [{ type: "text", text: String((value * percent) / 100) }] }));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
`,
  },

  filesystem: {
    'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile, writeFile, readdir, stat, mkdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";

const server = new McpServer({
  name: "{{projectName}}",
  version: "1.0.0",
});

const ROOT_DIR = process.env.ROOT_DIR || process.cwd();

server.tool("read_file", "Read file contents", { path: z.string() },
  async ({ path }) => {
    try {
      const content = await readFile(resolve(ROOT_DIR, path), "utf-8");
      return { content: [{ type: "text", text: content }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("write_file", "Write content to file", { path: z.string(), content: z.string() },
  async ({ path, content }) => {
    try {
      await writeFile(resolve(ROOT_DIR, path), content, "utf-8");
      return { content: [{ type: "text", text: \`Written to \${path}\` }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("list_dir", "List directory contents", { path: z.string().optional() },
  async ({ path }) => {
    try {
      const entries = await readdir(resolve(ROOT_DIR, path || "."), { withFileTypes: true });
      const items = entries.map(e => \`\${e.isDirectory() ? "📁" : "📄"} \${e.name}\`).join("\\n");
      return { content: [{ type: "text", text: items }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("file_info", "Get file info", { path: z.string() },
  async ({ path }) => {
    try {
      const s = await stat(resolve(ROOT_DIR, path));
      return { content: [{ type: "text", text: JSON.stringify({ path, type: s.isDirectory() ? "dir" : "file", size: s.size, modified: s.mtime }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("create_dir", "Create directory", { path: z.string() },
  async ({ path }) => {
    try {
      await mkdir(resolve(ROOT_DIR, path), { recursive: true });
      return { content: [{ type: "text", text: \`Created \${path}\` }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("delete_file", "Delete file", { path: z.string() },
  async ({ path }) => {
    try {
      await unlink(resolve(ROOT_DIR, path));
      return { content: [{ type: "text", text: \`Deleted \${path}\` }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
`,
  },

  weather: {
    'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "{{projectName}}",
  version: "1.0.0",
});

server.tool("current_weather", "Get current weather", { location: z.string() },
  async ({ location }) => {
    try {
      const res = await fetch(\`https://wttr.in/\${encodeURIComponent(location)}?format=j1\`);
      if (!res.ok) return { content: [{ type: "text", text: \`Error: \${res.status}\` }], isError: true };
      const data = await res.json();
      const c = data.current_condition?.[0];
      return { content: [{ type: "text", text: JSON.stringify({
        location: data.nearest_area?.[0]?.areaName?.[0]?.value || location,
        temp: c?.temp_C + "°C",
        feels_like: c?.FeelsLikeC + "°C",
        desc: c?.weatherDesc?.[0]?.value,
        humidity: c?.humidity + "%",
      }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("forecast", "Get 3-day forecast", { location: z.string() },
  async ({ location }) => {
    try {
      const res = await fetch(\`https://wttr.in/\${encodeURIComponent(location)}?format=j1\`);
      if (!res.ok) return { content: [{ type: "text", text: \`Error: \${res.status}\` }], isError: true };
      const data = await res.json();
      const forecast = data.weather?.slice(0, 3).map((d: any) => ({
        date: d.date, max: d.maxtempC + "°C", min: d.mintempC + "°C",
      }));
      return { content: [{ type: "text", text: JSON.stringify(forecast, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
`,
  },

  github: {
    'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "{{projectName}}",
  version: "1.0.0",
});

const headers: Record<string, string> = {
  Accept: "application/vnd.github.v3+json",
  ...(process.env.GITHUB_TOKEN ? { Authorization: \`Bearer \${process.env.GITHUB_TOKEN}\` } : {}),
};

async function gh(path: string) {
  const res = await fetch(\`https://api.github.com\${path}\`, { headers });
  if (!res.ok) throw new Error(\`GitHub API error: \${res.status}\`);
  return res.json();
}

server.tool("repo_info", "Get repo info", { owner: z.string(), repo: z.string() },
  async ({ owner, repo }) => {
    try {
      const d = await gh(\`/repos/\${owner}/\${repo}\`);
      return { content: [{ type: "text", text: JSON.stringify({ name: d.full_name, stars: d.stargazers_count, forks: d.forks_count, issues: d.open_issues_count }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("list_issues", "List issues", { owner: z.string(), repo: z.string(), limit: z.number().optional() },
  async ({ owner, repo, limit }) => {
    try {
      const data = await gh(\`/repos/\${owner}/\${repo}/issues?per_page=\${limit || 10}\`);
      return { content: [{ type: "text", text: JSON.stringify(data.map((i: any) => ({ number: i.number, title: i.title, state: i.state })), null, 2) }] }];
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

server.tool("user_info", "Get user info", { username: z.string() },
  async ({ username }) => {
    try {
      const d = await gh(\`/users/\${username}\`);
      return { content: [{ type: "text", text: JSON.stringify({ login: d.login, name: d.name, repos: d.public_repos, followers: d.followers }, null, 2) }] }];
    } catch (e) { return { content: [{ type: "text", text: \`Error: \${e}\` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
`,
  },

  database: {
    'src/index.ts': () => `#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "{{projectName}}",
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
    if (!data) return { content: [{ type: "text", text: \`Table '\${table}' not found\` }], isError: true };
    const schema = data[0] ? Object.keys(data[0]) : [];
    return { content: [{ type: "text", text: JSON.stringify(schema, null, 2) }] };
  });

server.tool("query", "Query table", { table: z.string(), limit: z.number().optional() },
  async ({ table, limit }) => {
    const data = db[table];
    if (!data) return { content: [{ type: "text", text: \`Table '\${table}' not found\` }], isError: true };
    return { content: [{ type: "text", text: JSON.stringify(data.slice(0, limit || 100), null, 2) }] };
  });

server.tool("insert", "Insert into table", { table: z.string(), data: z.record(z.unknown()) },
  async ({ table, data }) => {
    if (!db[table]) return { content: [{ type: "text", text: \`Table '\${table}' not found\` }], isError: true };
    db[table].push(data);
    return { content: [{ type: "text", text: \`Inserted into \${table}\` }] };
  });

server.tool("create_table", "Create new table", { name: z.string() },
  async ({ name }) => {
    if (db[name]) return { content: [{ type: "text", text: \`Table '\${name}' already exists\` }], isError: true };
    db[name] = [];
    return { content: [{ type: "text", text: \`Created table \${name}\` }] };
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
`,
  },
};

async function createProject(
  projectName: string,
  example?: Example,
): Promise<void> {
  const targetDir = resolve(process.cwd(), projectName);
  const description = `MCP Server: ${projectName}`;

  // Check if directory exists
  if (await fileExists(targetDir)) {
    console.error(`Error: Directory "${projectName}" already exists.`);
    process.exit(1);
  }

  console.log(`\n🚀 Creating MCP Server: ${projectName}\n`);

  const replacements: Record<string, string> = {
    projectName,
    description,
  };

  // Write base templates
  for (const [path, getTemplate] of Object.entries(TEMPLATES)) {
    const content = getTemplate();
    await writeTemplateFile(targetDir, path, content, replacements);
    console.log(`  ✓ ${path}`);
  }

  // Override with example templates if specified
  if (example) {
    const exampleTemplates = EXAMPLE_TEMPLATES[example];
    if (exampleTemplates) {
      for (const [path, getTemplate] of Object.entries(exampleTemplates)) {
        const content = getTemplate();
        await writeTemplateFile(targetDir, path, content, replacements);
        console.log(`  ✓ ${path} (from ${example} example)`);
      }
    }
  }

  console.log(`
✅ Project created successfully!

📁 ${projectName}/
   ├── src/
   │   └── index.ts      # MCP Server entry point
   ├── package.json
   ├── tsconfig.json
   └── README.md

Next steps:
  cd ${projectName}
  npm install
  npm run dev

Happy building! 🎉
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Parse arguments manually for simplicity
  let projectName: string | undefined;
  let example: string | undefined;
  let showHelp = false;
  let showVersion = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-h' || arg === '--help') {
      showHelp = true;
    } else if (arg === '-v' || arg === '--version') {
      showVersion = true;
    } else if (arg === '--example') {
      example = args[++i];
    } else if (!arg.startsWith('-')) {
      projectName = arg;
    }
  }

  if (showHelp) {
    printHelp();
    process.exit(0);
  }

  if (showVersion) {
    printVersion();
    process.exit(0);
  }

  if (!projectName) {
    printBanner();
    console.log('Error: Project name is required.\n');
    console.log('Usage: npx create-mcp-server <project-name>');
    console.log('Run with --help for more information.\n');
    process.exit(1);
  }

  const validationError = validateProjectName(projectName);
  if (validationError) {
    console.error(`Error: ${validationError}`);
    process.exit(1);
  }

  if (example && !EXAMPLES.includes(example as Example)) {
    console.error(`Error: Unknown example "${example}". Choices: ${EXAMPLES.join(', ')}`);
    process.exit(1);
  }

  await createProject(projectName, example as Example | undefined);
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
