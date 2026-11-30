import { createGymBodySchema } from "@/schemas/createGym.js";
import { UserAlreadyExistsError } from "@/use-cases/error/user-already-exists-error.js";
import { makeCreateGymUseCase } from "@/use-cases/factories/make-create-gym-use-case.js";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

export async function createGym(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = createGymBodySchema.safeParse(request.body);

  if (!bodyValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: bodyValidation.error.issues,
    });
  }

  const { title, description, phone, latitude, longitude } =
    bodyValidation.data;

  try {
    const createGymUseCase = makeCreateGymUseCase();

    await createGymUseCase.execute({
      title,
      description,
      phone,
      latitude,
      longitude,
    });

    return reply.status(201).send();
  } catch (error) {
    if (error instanceof UserAlreadyExistsError) {
      return reply.status(409).send({
        error: error.name,
        message: error.message,
      });
    }
    throw error;
  }
}
