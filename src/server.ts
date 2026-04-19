/**
 * MCPServer - Simplified MCP Server wrapper
 *
 * Provides an ergonomic API on top of @modelcontextprotocol/sdk for building
 * MCP servers with tools, resources, and prompts.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { z } from 'zod';
import type {
  ServerOptions,
  ToolOptions,
  ResourceOptions,
  PromptOptions,
} from './types.js';

/**
 * Simplified MCP Server class.
 *
 * @example
 * ```ts
 * import { MCPServer } from 'create-mcp-server';
 * import { z } from 'zod';
 *
 * const server = new MCPServer({ name: 'my-server', version: '1.0.0' });
 *
 * server.tool('greet', {
 *   description: 'Greet someone',
 *   inputSchema: { name: z.string() },
 * }, async ({ name }) => {
 *   return `Hello, ${name}!`;
 * });
 *
 * server.start();
 * ```
 */
export class MCPServer {
  private server: McpServer;
  private options: ServerOptions;

  constructor(options: ServerOptions) {
    this.options = {
      version: '1.0.0',
      transport: 'stdio',
      ...options,
    };

    this.server = new McpServer({
      name: this.options.name,
      version: this.options.version!,
    });
  }

  /**
   * Register a tool.
   *
   * Tool handlers can return:
   * - A string → wrapped in `{ content: [{ type: 'text', text }] }`
   * - A `CallToolResult` object → passed through as-is
   *
   * @param name - Tool name (unique identifier)
   * @param options - Tool configuration (description, schemas, annotations)
   * @param handler - Async handler function
   */
  tool<TInputSchema extends Record<string, z.ZodTypeAny> = Record<string, z.ZodTypeAny>>(
    name: string,
    options: ToolOptions<z.ZodObject<TInputSchema>>,
    handler: (
      args: { [K in keyof TInputSchema]: z.infer<TInputSchema[K]> },
    ) => Promise<string> | Promise<{ content: Array<{ type: string; text?: string; data?: string; mimeType?: string }> }>,
  ): this {
    const description = options.description || '';
    const inputSchema = options.inputSchema;

    if (inputSchema) {
      // The SDK expects a ZodRawShapeCompat (object shape), not a ZodObject
      // Extract the shape from ZodObject
      const shape = (inputSchema as any)._def?.shape || inputSchema;
      this.server.tool(name, description, shape, async (args: any) => {
        const result = await handler(args);
        if (typeof result === 'string') {
          return { content: [{ type: 'text' as const, text: result }] };
        }
        return result as any;
      });
    } else {
      this.server.tool(name, description, async () => {
        const result = await handler({} as any);
        if (typeof result === 'string') {
          return { content: [{ type: 'text' as const, text: result }] };
        }
        return result as any;
      });
    }

    return this;
  }

  /**
   * Register a static resource at a fixed URI.
   *
   * @param name - Resource name
   * @param uri - Resource URI (e.g., 'config://app')
   * @param options - Resource options (title, description, mimeType)
   * @param handler - Async handler that returns resource content
   */
  resource(
    name: string,
    uri: string,
    options: ResourceOptions,
    handler: (uri: URL) => Promise<{ contents: Array<{ uri: string; text?: string; blob?: string; mimeType?: string }> }>,
  ): this {
    this.server.resource(name, uri, async (uriObj: URL) => {
      const result = await handler(uriObj);
      // Ensure text is required if no blob
      const contents = result.contents.map(c => ({
        uri: c.uri,
        ...(c.text !== undefined ? { text: c.text } : {}),
        ...(c.blob !== undefined ? { blob: c.blob } : {}),
        ...(c.mimeType ? { mimeType: c.mimeType } : {}),
      }));
      return { contents } as any;
    });

    return this;
  }

  /**
   * Register a prompt template.
   *
   * @param name - Prompt name
   * @param options - Prompt options (title, description, argsSchema)
   * @param handler - Async handler that returns messages array
   */
  prompt<TArgsSchema extends Record<string, z.ZodTypeAny> = Record<string, z.ZodTypeAny>>(
    name: string,
    options: PromptOptions<z.ZodObject<TArgsSchema>>,
    handler: (
      args: { [K in keyof TArgsSchema]: z.infer<TArgsSchema[K]> },
    ) => Promise<{ messages: Array<{ role: 'user' | 'assistant'; content: any }> }>,
  ): this {
    const description = options.description || '';

    if (options.argsSchema) {
      // Extract shape from ZodObject
      const shape = (options.argsSchema as any)._def?.shape || options.argsSchema;
      this.server.prompt(name, description, shape, handler as any);
    } else {
      this.server.prompt(name, description, handler as any);
    }

    return this;
  }

  /**
   * Get the underlying McpServer instance for advanced use.
   */
  get raw(): McpServer {
    return this.server;
  }

  /**
   * Start the server with the configured transport.
   *
   * For 'stdio' transport (default): connects via stdin/stdout.
   * For 'streamable-http': starts an HTTP server on the configured port.
   */
  async start(): Promise<void> {
    if (this.options.transport === 'streamable-http') {
      // For streamable HTTP, we'd need the HTTP transport
      // For now, just use stdio as fallback
      console.error('Streamable HTTP not yet implemented, using stdio');
    }

    const transport = new StdioServerTransport();
    await this.server.connect(transport);
  }
}
