# test-filesystem

MCP Server: test-filesystem

## Quick Start

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm start
```

## Usage with Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "test-filesystem": {
      "command": "node",
      "args": ["<path>/dist/index.js"]
    }
  }
}
```

## License

MIT
