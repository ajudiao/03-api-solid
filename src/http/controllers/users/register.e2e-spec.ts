import { app } from "@/app.js";
import request from "supertest";
import { describe, beforeAll, afterAll, expect, it } from "vitest";

describe("Register (e2e)", () => {
  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should be able to register", async () => {
    const randon = Math.random()
    const response = await request(app.server).post("/users").send({
      name: "Andre Test",
      email: `teste${randon}@gmail.com`,
      password: "123456",
    });

    expect(response.statusCode).toEqual(201);
  });
});
