import type { FastifyReply, FastifyRequest } from "fastify";
import { authenticateSchema } from "@/schemas/authencate.js";
import { InvalidCredentialsError } from "@/use-cases/error/invalid-credentials-erros.js";
import { makeAutenticateUseCase } from "@/use-cases/factories/make-authentica-use-case.js";

export async function refresh(request: FastifyRequest, reply: FastifyReply) {
  await request.jwtVerify({ onlyCookie: true }); // Verify the JWT from the cookie

  const { role } = request.user

  const token = await reply.jwtSign({}, { sign: { sub: request.user.sub } });

  const refreshToken = await reply.jwtSign(
    { role },
    { sign: { sub: request.user.sub, expiresIn: "7d" } },
  );

  return reply
    .setCookie("refreshToken", refreshToken, {
      path: "/",
      httpOnly: true, // The cookie will only be accessible by the server, not by client-side JavaScript.
      secure: true, // The cookie will only be sent over HTTPS connections.
      sameSite: true, // The cookie will only be sent in requests originating from the same site.
    })
    .status(200)
    .send({
      token,
    });
}
