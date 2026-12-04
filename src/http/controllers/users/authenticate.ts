import type { FastifyReply, FastifyRequest } from "fastify";
import { authenticateSchema } from "@/schemas/authencate.js";
import { InvalidCredentialsError } from "@/use-cases/error/invalid-credentials-erros.js";
import { makeAutenticateUseCase } from "@/use-cases/factories/make-authentica-use-case.js";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const bodyValidation = authenticateSchema.safeParse(request.body);
  if (!bodyValidation.success) {
    return reply.status(400).send({
      error: "Formato invalido",
      message: bodyValidation.error.issues,
    });
  }

  const { email, password } = bodyValidation.data;

  try {
    const registerUseCase = makeAutenticateUseCase();

    const result = await registerUseCase.execute({
      email,
      password,
    });

    const token = await reply.jwtSign({ role: result.user.role, sub: result.user.id });
    const refreshToken = await reply.jwtSign(
      {
        role: result.user.role,
        sub: result.user.id,
      },
      { sign: { expiresIn: "7d" } },
    );


  return reply.setCookie("refreshToken", refreshToken, {
    path: "/",
    httpOnly: true, // The cookie will only be accessible by the server, not by client-side JavaScript.
    secure: true, // The cookie will only be sent over HTTPS connections.
    sameSite: true, // The cookie will only be sent in requests originating from the same site.
  }).status(200).send({
    token,
  });
    
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return reply.status(400).send({
        error: error.name,
        message: error.message,
      });
    }

    throw error;
  }

}
