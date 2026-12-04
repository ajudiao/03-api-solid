import { MaxDistanceError } from "@/use-cases/error/max-distance-error.js";
import { MaxNumberOfCheckInsError } from "@/use-cases/error/max-number-of-check-ins-error.js";
import { makeCheckInUseCase } from "@/use-cases/factories/make-check-in-use-case.js";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

export async function createCheckIn(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const createCheckInParamsSchema = z.object({
    gymId: z.string().uuid(),
  });

  const paramsValidation = createCheckInParamsSchema.safeParse(request.params);

  if (!paramsValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: paramsValidation.error.issues,
    });
  }

  const createCheckInBodySchema = z.object({
    latitude: z.number().refine((value) => {
      return Math.abs(value) <= 90;
    }),
    longitude: z.number().refine((value) => {
      return Math.abs(value) <= 180;
    }),
  });

  const bodyValidation = createCheckInBodySchema.safeParse(request.body);

  if (!bodyValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: bodyValidation.error.issues,
    });
  }

  const { gymId } = paramsValidation.data;
  const { latitude, longitude } = bodyValidation.data;

  const createCheckInUseCase = makeCheckInUseCase();

  try {
    await createCheckInUseCase.execute({
      gymId,
      userId: request.user.sub,
      userLatitude: latitude,
      userLongitude: longitude,
    });
  } catch (error) {
    if (error instanceof MaxDistanceError) {
      return reply.status(400).send({
        error: error.name,
        message: error.message,
      });
    }

    if (error instanceof MaxNumberOfCheckInsError) {
      return reply.status(409).send({
        error: error.name,
        message: error.message,
      });
    }

    throw error;
  }

  return reply.status(201).send();
}
