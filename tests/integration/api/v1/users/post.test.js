import { version as uuidVersion } from "uuid";
import orchestrator from "tests/orchestrator.js";
import user from "models/user.js";
import password from "models/password.js";
import webserver from "infra/webserver";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

describe("POST /api/v1/users", () => {
  describe("Anonymous user: ", () => {
    test("With unique and valid data", async () => {
      const response = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "daniel",
          features: ["read:activation_token"],
          email: "danielgrafael@gmail.com",
          password: "test",
        }),
      });

      expect(response.status).toBe(201);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: responseBody.id,
        username: "daniel",
        features: ["read:activation_token"],
        email: "danielgrafael@gmail.com",
        password: responseBody.password,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      const userInDatabase = await user.findOneByUsername("daniel");
      const correctPassMatch = await password.compare(
        "test",
        userInDatabase.password,
      );
      expect(correctPassMatch).toBe(true);

      const correctPassMatch2 = await password.compare(
        "incorrectPassword",
        userInDatabase.password,
      );
      expect(correctPassMatch2).toBe(false);
    });

    test("With duplicated `email`", async () => {
      const response1 = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "duplicatedemail1",
          features: ["read:activation_token"],
          email: "duplicateemail1@gmail.com",
          password: "test",
        }),
      });

      expect(response1.status).toBe(201);

      const response2 = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "duplicatedemail2",
          features: ["read:activation_token"],
          email: "duplicateemail1@gmail.com",
          password: "test",
        }),
      });

      const result = await response2.json();

      expect(response2.status).toBe(400);
      expect(result).toEqual({
        name: "ValidationError",
        message: "email already in use",
        action: "provide another email",
        status_code: 400,
      });
    });

    test("With duplicated `username`", async () => {
      const response1 = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "duplicatedusername",
          features: ["read:activation_token"],
          email: "nonDuplicatedEmail@gmail.com",
          password: "test",
        }),
      });

      expect(response1.status).toBe(201);

      const response2 = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "duplicatedusername",
          features: ["read:activation_token"],
          email: "duplicateemai2@gmail.com",
          password: "test",
        }),
      });

      const result = await response2.json();

      expect(response2.status).toBe(400);
      expect(result).toEqual({
        name: "ValidationError",
        message: "username already in use",
        action: "provide another username",
        status_code: 400,
      });
    });

    test("With empty `username`", async () => {
      const response = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "",
          features: ["read:activation_token"],
          email: "nonDuplicatedEmail@gmail.com",
          password: "test",
        }),
      });

      expect(response.status).toBe(400);

      const result = await response.json();

      expect(result).toEqual({
        name: "ValidationError",
        message: "username field is mandatory",
        action: "please provide value to username",
        status_code: 400,
      });
    });

    test("With empty `email`", async () => {
      const response = await fetch("http://localhost:3000/api/v1/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: "username",
          features: ["read:activation_token"],
          email: "",
          password: "test",
        }),
      });

      expect(response.status).toBe(400);

      const result = await response.json();

      expect(result).toEqual({
        name: "ValidationError",
        message: "email field is mandatory",
        action: "please provide value to email",
        status_code: 400,
      });
    });
  });

  describe("Default user", () => {
    test("With unique and valid data", async () => {
      const user1 = await orchestrator.createUser();
      await orchestrator.createActiveUser(user1);
      const user1SessionObject = await orchestrator.createSession(user1.id);

      const user2Response = await fetch(
        `${webserver.getOrigin()}/api/v1/users`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session_id=${user1SessionObject.token}`,
          },
          body: JSON.stringify({
            username: "usuariologado",
            email: "usuariologado@curso.dev",
            password: "senha123",
          }),
        },
      );

      expect(user2Response.status).toBe(403);

      const user2ResponseBody = await user2Response.json();

      expect(user2ResponseBody).toEqual({
        name: "ForbiddenError",
        message: "user not allowed.",
        action: "not allowed. feature create:user missing.",
        status_code: 403,
      });
    });
  });
});
