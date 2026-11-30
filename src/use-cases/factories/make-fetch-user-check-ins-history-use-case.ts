import { PrismaCheckInsRepository } from "@/repositories/prisma/prisma-check-ins-repository.js";
import { FetchCheckInsHistoryUseCase } from "../fetch-user-check-ins-history.js";

export function makeFetchUserCheckInsHistoryUseCase() {
  const checkInsRepository = new PrismaCheckInsRepository();

  return new FetchCheckInsHistoryUseCase(checkInsRepository);
}
