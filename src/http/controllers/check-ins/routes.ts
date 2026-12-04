import { verifyJwt } from "@/http/middlewares/verify-jwt.js";
import type { FastifyInstance } from "fastify";
import { createCheckIn } from "./create.js";
import { historyCheckIn } from "./history.js";
import { metrics } from "./metrics.js";
import { validateCheckIn } from "./validate.js";
import { verifyUserRole } from "@/http/middlewares/verify-user-role.js";
import { app } from "@/app.js";


export async function checkInsRoutes(app: FastifyInstance) {
    app.addHook("onRequest", verifyJwt)

    app.post("/gyms/:gymId/check-ins", createCheckIn)

    app.get("/check-ins/history", historyCheckIn)
    app.get("/check-ins/metrics", metrics)

    app.patch("/check-ins/:checkInId/validate", { onRequest: [verifyUserRole("ADMIN")] }, validateCheckIn)
}