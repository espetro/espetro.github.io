/**
 * Minimal WebMCP registration: https://webmachinelearning.github.io/webmcp/
 * No polyfill: in browsers without `modelContext` every call is a no-op.
 */

export interface WebMcpTool<Input = Record<string, unknown>> {
  /** 1 to 128 characters of `A-Z a-z 0-9 _ - .`, unique in the document. */
  name: string;
  title?: string;
  description: string;
  /** JSON Schema of the input object. */
  inputSchema?: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    untrustedContentHint?: boolean;
    consequentialHint?: boolean;
  };
  /** Resolve with any JSON-serialisable value. */
  execute: (input: Input) => unknown;
}

export interface ModelContext {
  registerTool: (
    tool: WebMcpTool,
    options?: { signal?: AbortSignal },
  ) => unknown;
}

export interface RegisterOptions {
  /** Defaults to the browser's own `modelContext`. */
  context?: ModelContext;
  onError?: (error: unknown, tool: WebMcpTool) => void;
}

export interface Registration {
  supported: boolean;
  /** Names of the tools the browser accepted. */
  ready: Promise<string[]>;
  unregister: () => void;
}

type Host = { modelContext?: ModelContext };

/** `document.modelContext` per the spec, `navigator` for older Chrome builds. */
export const getModelContext = (): ModelContext | undefined => {
  const scope = globalThis as { document?: Host; navigator?: Host };
  return scope.document?.modelContext ?? scope.navigator?.modelContext;
};

export const registerTools = (
  tools: readonly WebMcpTool[],
  { context = getModelContext(), onError }: RegisterOptions = {},
): Registration => {
  const controller = new AbortController();
  const unregister = () => controller.abort();
  if (!context) {
    return { supported: false, ready: Promise.resolve([]), unregister };
  }

  const register = async (tool: WebMcpTool) => {
    try {
      await context.registerTool(tool, { signal: controller.signal });
      return [tool.name];
    } catch (error) {
      if (!controller.signal.aborted) onError?.(error, tool);
      return [];
    }
  };

  return {
    supported: true,
    ready: Promise.all(tools.map(register)).then((names) => names.flat()),
    unregister,
  };
};
