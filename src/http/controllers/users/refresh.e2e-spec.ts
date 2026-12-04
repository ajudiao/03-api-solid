import { app } from "@/app.js";
import request from "supertest";
import { describe, beforeAll, afterAll, expect, it } from "vitest";

describe("Refresh Token (e2e)", () => {
  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should be able to refresh token", async () => {
    const randon = Math.random();
    await request(app.server)
      .post("/users")
      .send({
        name: "Andre Test",
        email: `teste${randon}@gmail.com`,
        password: "123456",
      });

    const authResponse = await request(app.server)
      .post("/sessions")
      .send({
        email: `teste${randon}@gmail.com`,
        password: "123456",
      });

    expect(authResponse.statusCode).toEqual(200);
    expect(authResponse.body).toEqual({
        token: expect.any(String)
    })
    expect(authResponse.get("set-cookie")).toEqual([
      expect.stringContaining("refreshToken="),
    ]);

  });
});
