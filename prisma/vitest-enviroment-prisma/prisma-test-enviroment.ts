import { execSync } from "child_process";
import { randomUUID } from "crypto";
import "dotenv/config";
import type { Environment } from "vitest/runtime";

function generateDatabaseUrl(schema: string): string {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não está definido no arquivo .env");
  }

  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set("schema", schema);

  return url.toString();
}

export default <Environment>{
  name: "prisma-test-environment",
  transformMode: "ssr",

  async setup() {
    const schema = `test_${randomUUID().replace(/-/g, "")}`; // const schema = randomUUID() // cria um schema único para cada teste, evitando conflitos entre testes paralelos
    const databaseUrl = generateDatabaseUrl(schema);

    process.env.DATABASE_URL = databaseUrl;

    try {
      execSync("npx prisma migrate deploy", {
        env: process.env,
        stdio: "inherit",
      });
    } catch (error) {
      throw new Error("Erro ao executar as migrations de teste", {
        cause: error,
      });
    }

    const { prisma } = await import("@/lib/prisma.js");

    return {
      teardown: async () => {
        try {
          await prisma.$executeRawUnsafe(
            `DROP SCHEMA IF EXISTS "${schema}" CASCADE;`
          );
        } finally {
          await prisma.$disconnect();
        }
      },
    };
  },
};