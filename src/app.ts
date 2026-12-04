import fastify from "fastify";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import fastifyJwt from "@fastify/jwt";
import { usersRoutes } from "./http/controllers/users/routes.js";
import { gymsRoutes } from "./http/controllers/gyms/routes.js";
import { checkInsRoutes } from "./http/controllers/check-ins/routes.js";

export const app = fastify();

app.register(usersRoutes);
app.register(gymsRoutes)
app.register(checkInsRoutes)

app.register(fastifyJwt, {
  secret: env.JWT_SECRET,
});

app.setErrorHandler((error, _, reply) => {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: "Validation failed",
      message: error.issues,
    });
  }

  if (env.NODE_ENV !== "production") {
    console.error(error);
  } else {
    // TODO: Here we should log the error to an external tool like DataDog/NewRelic/Sentry
  }

  return reply.status(500).send({
    error: "Internal server error",
    message: "An unexpected error occurred.",
  });
});
