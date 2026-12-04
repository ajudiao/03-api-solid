import { z } from "zod";

export const registerBodySchema = z.object({
  name: z.string(),
  email: z.email(),
  password: z.string().min(6),
  role: z.enum(["USER", "ADMIN"]).default("USER"),
});
