import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/web/src/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["packages/shared/src/**/*.ts", "packages/github-client/src/**/*.ts", "apps/web/src/lib/**/*.ts"],
      exclude: ["**/*.test.ts", "**/index.ts", "**/fixtures/**"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
