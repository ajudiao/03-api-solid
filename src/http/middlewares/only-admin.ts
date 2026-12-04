import type { FastifyReply, FastifyRequest } from "fastify";


export async function onlyAdmin(request: FastifyRequest, reply: FastifyReply) {
  const userRole = request.user.role;

  if (userRole !== "ADMIN") {
    return reply.status(403).send({
      error: "Forbidden",
      message: "You do not have permission to access this resource.",
    });
  }
}