import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Real subprocess fixtures build an esbuild bundle and run several Git commands; under a parallel
    // monorepo test run they can exceed the 5 s default without indicating a product failure.
    testTimeout: 30_000,
    hookTimeout: 30_000
  }
});
