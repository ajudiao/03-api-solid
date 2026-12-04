
import { makeGetUserMetricsUseCase } from "@/use-cases/factories/make-get-user-metrics-use-case.js";
import { makeValidateCheckInUseCase } from "@/use-cases/factories/make-validate-check-in-use-case.js";
import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";



export async function validateCheckIn(request: FastifyRequest, reply: FastifyReply) {
  const validateCheckInSchema = z.object({
    checkInId: z.string().uuid(),
  });

  const { checkInId } = validateCheckInSchema.parse(request.params);

  const validateCheckInUseCase = makeValidateCheckInUseCase();
    
  await validateCheckInUseCase.execute({
    checkInId,
  });
  
  return reply.status(204).send();
  
}