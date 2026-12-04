import { verifyJwt } from "@/http/middlewares/verify-jwt.js";
import type { FastifyInstance } from "fastify";
import { createGym } from "./createGym.js";
import { nearby } from "./nearby.js";
import { search } from "./search.js";
import { verifyUserRole } from "@/http/middlewares/verify-user-role.js";

export async function gymsRoutes(app: FastifyInstance) {
  app.addHook("onRequest", verifyJwt);

  app.post("/gyms", { onRequest: [verifyUserRole("ADMIN")]}, createGym);

  app.get("/gyms/search", search);
  app.get("/gyms/nearby", nearby);
}
