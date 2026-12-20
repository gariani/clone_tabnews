import { version as uuidVersion } from "uuid";
import orchestrator from "tests/orchestrator.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

describe("GET /api/v1/users/[username]", () => {
  describe("Anonymous user: ", () => {
    test("With exact case match", async () => {
      await orchestrator.createUser({
        username: "SameCase",
        features: ["read:activation_token"],
        email: "SameCase@gmail.com",
        password: "test",
      });

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/SameCase`,
      );

      const body = await response.json();
      expect(body).toEqual({
        id: body.id,
        features: ["read:activation_token"],
        created_at: body.created_at,
        updated_at: body.updated_at,
        username: "SameCase",
      });
    });

    test("With case mismatch", async () => {
      await orchestrator.createUser({
        username: "DifferentCase",
        features: ["read:activation_token"],
        email: "DifferentCase@gmail.com",
        password: "test",
      });

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/differentcase`,
      );

      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body).toEqual({
        id: body.id,
        username: "DifferentCase",
        features: ["read:activation_token"],
        created_at: body.created_at,
        updated_at: body.updated_at,
      });
    });

    test("Non-existent user", async () => {
      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/NotExists`,
      );

      const body = await response.json();

      expect(response.status).toBe(404);
      expect(body).toEqual({
        name: "NotFoundError",
        message: "Username not found",
        action: "Try another one",
        status_code: 404,
      });
    });
  });
});
