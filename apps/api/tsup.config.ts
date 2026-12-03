import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  // Self-contained bundle: every dependency (and the workspace packages, which ship TS source) goes into dist/,
  // so the runtime image needs no node_modules (see Dockerfile). The Prisma 7 query compiler is plain JS + wasm
  // embedded as base64, so it bundles too.
  noExternal: [/.*/],
  // Optional native addon that `pg` tries to require; we never use it.
  external: ["pg-native"],
  // Bundled CommonJS deps (express, pg, …) call require() for Node builtins; ESM has no require, so provide one.
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
  },
});
