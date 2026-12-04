import type { FastifyReply, FastifyRequest } from "fastify";

export function verifyUserRole(roleToVerify: "USER" | "ADMIN") {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const userRole = request.user.role;

    if (userRole !== roleToVerify) {
      return reply.status(403).send({
        error: "Forbidden",
        message: "You do not have permission to access this resource.",
      });
    }
  };
}
