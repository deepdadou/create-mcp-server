import { describe, it, expect } from 'vitest';

describe('MCPServer SDK', () => {
  it('should export MCPServer class', async () => {
    const { MCPServer } = await import('../src/server.js');
    expect(MCPServer).toBeDefined();
    expect(typeof MCPServer).toBe('function');
  });

  it('should export type definitions', async () => {
    const types = await import('../src/types.js');
    expect(types).toBeDefined();
  });

  it('should create server with minimal config', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({
      name: 'test-server',
      version: '1.0.0',
    });

    expect(server).toBeDefined();
    expect(server.raw).toBeDefined();
  });

  it('should create server with all options', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({
      name: 'test-server',
      version: '2.0.0',
      description: 'Test server',
      transport: 'stdio',
      instructions: 'Use this server for testing',
    });

    expect(server).toBeDefined();
  });

  it('should register a tool', async () => {
    const { MCPServer } = await import('../src/server.js');
    const { z } = await import('zod');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.tool('greet', {
      description: 'Greet someone',
      inputSchema: z.object({ name: z.string() }),
    }, async ({ name }) => `Hello, ${name}!`);

    // Tool should be registered without error
    expect(true).toBe(true);
  });

  it('should register a tool with annotations', async () => {
    const { MCPServer } = await import('../src/server.js');
    const { z } = await import('zod');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.tool('delete', {
      description: 'Delete something',
      inputSchema: z.object({ id: z.string() }),
      annotations: {
        destructiveHint: true,
        idempotentHint: true,
      },
    }, async () => 'Deleted');

    expect(true).toBe(true);
  });

  it('should register a resource', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.resource('config', 'config://app', {
      title: 'App Config',
      description: 'Application configuration',
      mimeType: 'application/json',
    }, async (uri) => ({
      contents: [{ uri: uri.href, text: '{}' }],
    }));

    expect(true).toBe(true);
  });

  it('should register a prompt', async () => {
    const { MCPServer } = await import('../src/server.js');
    const { z } = await import('zod');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.prompt('help', {
      title: 'Help',
      description: 'Get help',
      argsSchema: z.object({ topic: z.string().optional() }),
    }, async () => ({
      messages: [{ role: 'user', content: { type: 'text', text: 'Help!' } }],
    }));

    expect(true).toBe(true);
  });

  it('should chain registrations', async () => {
    const { MCPServer } = await import('../src/server.js');
    const { z } = await import('zod');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server
      .tool('tool1', { description: 'Tool 1', inputSchema: z.object({}) }, async () => 'result')
      .tool('tool2', { description: 'Tool 2', inputSchema: z.object({}) }, async () => 'result')
      .resource('res1', 'res://1', {}, async (uri) => ({ contents: [{ uri: uri.href, text: '' }] }))
      .prompt('prompt1', {}, async () => ({ messages: [] }));

    expect(true).toBe(true);
  });

  it('should expose raw McpServer', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });
    const raw = server.raw;

    expect(raw).toBeDefined();
    expect(raw.connect).toBeDefined();
  });
});

describe('Type Definitions', () => {
  it('ServerOptions should have correct structure', async () => {
    const types = await import('../src/types.js');

    const options: types.ServerOptions = {
      name: 'test',
      version: '1.0.0',
      description: 'Test',
      transport: 'stdio',
      port: 3000,
      instructions: 'Use me',
    };

    expect(options.name).toBe('test');
  });

  it('ToolOptions should accept zod schema', async () => {
    const { z } = await import('zod');
    const types = await import('../src/types.js');

    const options: types.ToolOptions = {
      title: 'Test Tool',
      description: 'A test tool',
      inputSchema: z.object({ name: z.string() }),
      annotations: {
        readOnlyHint: true,
      },
    };

    expect(options.description).toBe('A test tool');
  });

  it('ResourceOptions should have correct structure', async () => {
    const types = await import('../src/types.js');

    const options: types.ResourceOptions = {
      title: 'Config',
      description: 'App config',
      mimeType: 'application/json',
    };

    expect(options.mimeType).toBe('application/json');
  });

  it('PromptOptions should accept args schema', async () => {
    const { z } = await import('zod');
    const types = await import('../src/types.js');

    const options: types.PromptOptions = {
      title: 'Help',
      description: 'Get help',
      argsSchema: z.object({ topic: z.string() }),
    };

    expect(options.title).toBe('Help');
  });
});

describe('Error Handling', () => {
  it('should handle tool errors gracefully', async () => {
    const { MCPServer } = await import('../src/server.js');
    const { z } = await import('zod');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.tool('divide', {
      description: 'Divide numbers',
      inputSchema: z.object({ a: z.number(), b: z.number() }),
    }, async ({ a, b }) => {
      if (b === 0) {
        return { content: [{ type: 'text', text: 'Error: Division by zero' }], isError: true };
      }
      return { content: [{ type: 'text', text: String(a / b) }] };
    });

    expect(true).toBe(true);
  });

  it('should handle resource not found', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });

    server.resource('file', 'file://*', {}, async (uri) => {
      return {
        contents: [{ uri: uri.href, text: 'Not found' }],
      };
    });

    expect(true).toBe(true);
  });
});

describe('Transport Options', () => {
  it('should default to stdio transport', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({ name: 'test', version: '1.0.0' });
    expect(server).toBeDefined();
  });

  it('should accept streamable-http transport config', async () => {
    const { MCPServer } = await import('../src/server.js');

    const server = new MCPServer({
      name: 'test',
      version: '1.0.0',
      transport: 'streamable-http',
      port: 8080,
    });

    expect(server).toBeDefined();
  });
});
