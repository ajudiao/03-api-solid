import { app } from "@/app.js";
import request from "supertest";
import { describe, beforeAll, afterAll, expect, it } from "vitest";
import { email } from "zod";

describe("Register (e2e)", () => {
  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should be able to get profile", async () => {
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

    const { token } = authResponse.body;

    const profileResponse = await request(app.server)
      .get("/me")
      .set("Authorization", `Bearer ${token}`)
      .send();

    expect(profileResponse.statusCode).toEqual(200);
    expect(profileResponse.body.user).toEqual(
      expect.objectContaining({
        email: `teste${randon}@gmail.com`,
      }),
    );
  });
});
