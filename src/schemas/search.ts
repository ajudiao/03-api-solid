import { z } from "zod";


export const searchQuerySchema = z.object({
    q: z.string(),
    page: z.coerce.number().min(1).default(1)
})