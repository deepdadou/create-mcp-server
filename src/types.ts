/**
 * Type definitions for the create-mcp-server SDK
 */

import type { z } from 'zod';

/** Server configuration options */
export interface ServerOptions {
  /** Server name (required) */
  name: string;
  /** Server version (default: '1.0.0') */
  version?: string;
  /** Server description */
  description?: string;
  /** Transport type (default: 'stdio') */
  transport?: 'stdio' | 'streamable-http';
  /** HTTP port for streamable-http transport */
  port?: number;
  /** Server instructions for the client */
  instructions?: string;
}

/** Options for registering a tool */
export interface ToolOptions<TInputSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  /** Human-readable tool name (optional, defaults to tool id) */
  title?: string;
  /** Tool description */
  description?: string;
  /** Input schema using Zod */
  inputSchema?: TInputSchema;
  /** Output schema using Zod (optional) */
  outputSchema?: z.ZodTypeAny;
  /** Tool annotations */
  annotations?: {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
  };
}

/** Options for registering a resource */
export interface ResourceOptions {
  /** Resource title */
  title?: string;
  /** Resource description */
  description?: string;
  /** MIME type */
  mimeType?: string;
}

/** Options for registering a prompt */
export interface PromptOptions<TArgsSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  /** Prompt title */
  title?: string;
  /** Prompt description */
  description?: string;
  /** Arguments schema using Zod */
  argsSchema?: TArgsSchema;
}
