import { Prisma, type Gym } from "@/generated/prisma/client.js";
import type { GymCreateInput } from "@/generated/prisma/models/Gym.js";
import type { GymsRepository } from "../gyms-repository.js";
import { prisma } from "@/lib/prisma.js";
import { env } from "@/config/env.js";

const databaseSchema =
  new URL(env.DATABASE_URL).searchParams.get("schema") ?? "public";

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

export class PrismaGymsRepository implements GymsRepository {
  async create(data: GymCreateInput): Promise<Gym> {
    const gym = prisma.gym.create({
      data,
    });

    return gym;
  }
  async findById(id: string): Promise<Gym | null> {
    const gym = prisma.gym.findUnique({
      where: {
        id,
      },
    });

    return gym;
  }
  async search({
    query,
    page,
  }: {
    query: string;
    page: number;
  }): Promise<Gym[]> {
    const gyms = prisma.gym.findMany({
      where: {
        title: {
          contains: query,
        },
      },
      take: 20,
      skip: (page - 1) * 20,
    });

    return gyms;
  }
  async findManyNearby({
    latitude,
    longitude,
  }: {
    latitude: number;
    longitude: number;
  }): Promise<Gym[]> {
    const gymsTable = Prisma.raw(
      `${quoteIdentifier(databaseSchema)}."gyms"`,
    );

    const gyms = await prisma.$queryRaw<Gym[]>`
    SELECT * FROM ${gymsTable}
    WHERE (
      6371 * acos(
        LEAST(1, GREATEST(-1,
          cos(radians(${latitude})) *
          cos(radians(latitude)) *
          cos(radians(longitude) - radians(${longitude})) +
          sin(radians(${latitude})) *
          sin(radians(latitude))
        ))
      )
    ) <= 10
  `;

    return gyms;
  }
}
