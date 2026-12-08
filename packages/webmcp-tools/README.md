# webmcp-tools

Zero-dependency helpers for [WebMCP](https://webmachinelearning.github.io/webmcp/). It ships TypeScript source, so the consumer needs a bundler that compiles it (Vite, Astro and the like).

```ts
import { registerTools } from "webmcp-tools";

registerTools([
  {
    name: "get_time",
    description: "Current time as an ISO string.",
    annotations: { readOnlyHint: true },
    execute: () => new Date().toISOString(),
  },
]);
```

Browsers without `document.modelContext` do nothing; there is no polyfill. Call `unregister()` on the returned object to remove the tools.

`webmcp-tools/discovery` is for build time: `toSkillMarkdown` documents the tools as an agent skill, and `toAiCatalog` lists that skill in an ARD catalog (`/.well-known/ai-catalog.json`).
