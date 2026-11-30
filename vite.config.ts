import { defineConfig } from "vitest/config";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsConfigPaths()],

  test: {
    dir: "src",

    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["use-cases/**/*.spec.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "e2e",
          include: ["http/**/*.e2e-spec.ts"],
          environment: "./prisma/vitest-enviroment-prisma/prisma-test-enviroment.ts",
        },
      },
    ],
  },
});