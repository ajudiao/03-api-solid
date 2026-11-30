import { searchQuerySchema } from "@/schemas/search.js";
import { makeSearchGymsUseCase } from "@/use-cases/factories/make-search-gyms-use-case.js";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function search(request: FastifyRequest, reply: FastifyReply) {
      const searchQueryValidation = searchQuerySchema.safeParse(request.params);

  if (!searchQueryValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: searchQueryValidation.error.issues,
    });
  }

  const { q, page } = searchQueryValidation.data

  const searchGymsUseCase = makeSearchGymsUseCase()

  const { gyms } = await searchGymsUseCase.execute({query: q, page})

  return reply.status(200).send({
    gyms
  })

}
