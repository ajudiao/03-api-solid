import { app } from "@/app.js";
import request from "supertest";
import { describe, beforeAll, afterAll, expect, it } from "vitest";
import { email } from "zod";

describe("Authenticate (e2e)", () => {
  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should be able to authenticate", async () => {
    const randon = Math.random();
    await request(app.server)
      .post("/users")
      .send({
        name: "Andre Test",
        email: `teste${randon}@gmail.com`,
        password: "123456",
      });

    const response = await request(app.server)
      .post("/sessions")
      .send({
        email: `teste${randon}@gmail.com`,
        password: "123456",
      });

    expect(response.statusCode).toEqual(200);
    expect(response.body).toEqual({
        token: expect.any(String)
    })
  });
});
