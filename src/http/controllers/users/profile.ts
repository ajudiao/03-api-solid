import { ResourceNotFoundError } from "@/use-cases/error/resource-not-found-error.js";
import { makeGetUserProfileUseCase } from "@/use-cases/factories/make-get-user-profile.js";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function profile(request: FastifyRequest, reply: FastifyReply) {

  const getUserProfileUseCase = makeGetUserProfileUseCase();

  const { user } = await getUserProfileUseCase.execute({
    userId: request.user.sub,
  });

  if (!user) {
    throw new ResourceNotFoundError();
  }

  // delete user.password_hash;
  const { password_hash, ...userWithoutPassword } = user;

  return reply.status(200).send({
    user: userWithoutPassword,
  });
}