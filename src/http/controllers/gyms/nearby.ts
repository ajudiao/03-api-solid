import { nearbySchema } from "@/schemas/nearby.js";
import { makeFetchNearbyGymsUseCase } from "@/use-cases/factories/make-fetch-nearby-gyms-use-case.js";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function nearby(request: FastifyRequest, reply: FastifyReply) {

  const searchQueryValidation = nearbySchema.safeParse(request.query);

  if (!searchQueryValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: searchQueryValidation.error.issues,
    });
  }

  const { longitude, latitude } = searchQueryValidation.data;

  const fetchNearbyGymsUseCase = makeFetchNearbyGymsUseCase();

  const { gyms } = await fetchNearbyGymsUseCase.execute({
    userLatitude: latitude,
    userLongitude: longitude,
  });

  return reply.status(200).send({
    gyms,
  });
}
