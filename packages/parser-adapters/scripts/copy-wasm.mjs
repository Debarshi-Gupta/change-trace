import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, resolve } from "node:path";

const require = createRequire(import.meta.url);
const output = resolve(process.cwd(), process.argv[2] ?? "dist");
const assets = [
  "web-tree-sitter/web-tree-sitter.wasm",
  "tree-sitter-java/tree-sitter-java.wasm",
  "tree-sitter-typescript/tree-sitter-typescript.wasm",
  "tree-sitter-typescript/tree-sitter-tsx.wasm",
  "tree-sitter-javascript/tree-sitter-javascript.wasm"
];
await mkdir(output, { recursive: true });
for (const asset of assets) await copyFile(require.resolve(asset), resolve(output, basename(asset)));
