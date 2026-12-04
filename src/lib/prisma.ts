import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";

const databaseUrl = new URL(env.DATABASE_URL);
const schema = databaseUrl.searchParams.get("schema");
databaseUrl.searchParams.delete("schema");

const adapter = new PrismaPg(
  { connectionString: databaseUrl.toString() },
  schema ? { schema } : undefined,
);
export const prisma = new PrismaClient({ adapter });
