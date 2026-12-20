import { version as uuidVersion } from "uuid";
import orchestrator from "tests/orchestrator.js";
import user from "models/user.js";
import password from "models/password.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

describe("PATCH /api/v1/users/[username]", () => {
  describe("Anonymous user: ", () => {
    test("Wiht unique `username`", async () => {
      const createdUser = await orchestrator.createUser();

      const origin = webserver.getOrigin();

      console.log("WEB SERVER ORIGIN:", origin);

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${createdUser.username}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        },
      );

      expect(response.status).toBe(403);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        action: "not allowed. feature update:user missing.",
        message: "user not allowed.",
        name: "ForbiddenError",
        status_code: 403,
      });
    });
  });
});

describe("PATCH /api/v1/users/[username]", () => {
  describe("Default user: ", () => {
    test("With nonexistent 'username'", async () => {
      const createdUser = await orchestrator.createUser();
      const activatedUser = await orchestrator.createActiveUser(createdUser);
      const sessionObject = await orchestrator.createSession(activatedUser);

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/NonExistentUser`,
        {
          method: "PATCH",
          headers: {
            cookie: `session_id=${sessionObject.token}`,
          },
        },
      );

      const body = await response.json();

      expect(body.status_code).toBe(404);
      expect(body).toEqual({
        name: "NotFoundError",
        message: "Username not found",
        action: "Try another one",
        status_code: 404,
      });
    });

    test("With existent 'username'", async () => {
      const createdUser = await orchestrator.createUser();

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${createdUser.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: "uniqueUser2",
          }),
        },
      );

      expect(response.status).toBe(403);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        action: "not allowed. feature update:user missing.",
        message: "user not allowed.",
        name: "ForbiddenError",
        status_code: 403,
      });
    });

    test("With 'userA' targeting `userB`", async () => {
      const userA = await orchestrator.createUser({
        username: "userA",
        features: ["read:activation_token"],
      });

      const userB = await orchestrator.createUser({
        username: "userB",
        features: ["read:activation_token"],
      });

      const activatedUserB = await orchestrator.createActiveUser(userB);
      const sessionObjectUserB =
        await orchestrator.createSession(activatedUserB);

      const userBResponse = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${userA.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: `session_id=${sessionObjectUserB.token}`,
          },
          body: JSON.stringify({
            username: "userC",
          }),
        },
      );

      expect(userBResponse.status).toBe(403);

      const bodyB = await userBResponse.json();
      expect(bodyB).toEqual({
        name: "ForbiddenError",
        message: "This user does not have permission to update another user.",
        action: "Check the user features and credentials.",
        status_code: 403,
      });
    });

    test("With existent 'email'", async () => {
      const user3 = await orchestrator.createUser({
        username: "user3",
        features: ["read:activation_token"],
        email: "user3@gmail.com",
      });

      const user4 = await orchestrator.createUser({
        username: "user4",
        features: ["read:activation_token"],
        email: "user4@gmail.com",
      });

      const activatedUser4 = await orchestrator.createActiveUser(user4);
      const sessionObjectUser4 =
        await orchestrator.createSession(activatedUser4);

      const user3Response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${user4.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: `session_id=${sessionObjectUser4.token}`,
          },
          body: JSON.stringify({
            email: user3.email,
          }),
        },
      );

      expect(user3Response.status).toBe(400);

      const body3 = await user3Response.json();
      expect(body3).toEqual({
        name: "ValidationError",
        message: "email already in use",
        action: "provide another email",
        status_code: 400,
      });
    });

    test("With non existent 'email'", async () => {
      const user5 = await orchestrator.createUser({
        email: "user5@gmail.com",
      });

      const activatedUser = await orchestrator.createActiveUser(user5);
      const sessionObject = await orchestrator.createSession(activatedUser);

      const user3Response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${user5.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: `session_id=${sessionObject.token}`,
          },
          body: JSON.stringify({
            email: "user6@gmail.com",
          }),
        },
      );

      expect(user3Response.status).toBe(200);

      const response3Body = await user3Response.json();

      expect(uuidVersion(response3Body.id)).toBe(4);
      expect(Date.parse(response3Body.created_at)).not.toBeNaN();
      expect(Date.parse(response3Body.updated_at)).not.toBeNaN();

      expect(response3Body.updated_at > response3Body.created_at).toBe(true);
    });

    test("With new 'password'", async () => {
      const newPasswordUser = await orchestrator.createUser({
        username: "newpassworduser1",
        features: ["read:activation_token"],
        email: "newpassworduser1@gmail.com",
      });

      const activatedUser =
        await orchestrator.createActiveUser(newPasswordUser);

      const sessionObject = await orchestrator.createSession(activatedUser);

      const user3Response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/newpassworduser1`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: `session_id=${sessionObject.token}`,
          },
          body: JSON.stringify({
            password: "newpassworduser2",
          }),
        },
      );

      const response3Body = await user3Response.json();

      expect(uuidVersion(response3Body.id)).toBe(4);
      expect(Date.parse(response3Body.created_at)).not.toBeNaN();
      expect(Date.parse(response3Body.updated_at)).not.toBeNaN();

      expect(response3Body.updated_at > response3Body.created_at).toBe(true);

      const userInDatabase = await user.findOneByUsername("newpassworduser1");
      const correctPassMatch = await password.compare(
        "newpassworduser2",
        userInDatabase.password,
      );
      expect(correctPassMatch).toBe(true);

      const incorrectPassword = await password.compare(
        "newpassworduser1",
        userInDatabase.password,
      );
      expect(incorrectPassword).toBe(false);
    });
  });

  describe("Privileged user", (async) => {
    test("With `update:user:others` targe `defaultUser ", async () => {
      const privilegedUser = await orchestrator.createUser({});

      const defaultUser = await orchestrator.createUser({});

      const activatedPrivilegedUser =
        await orchestrator.createActiveUser(privilegedUser);

      await orchestrator.addFeaturesToUser(privilegedUser, [
        "update:user:others",
      ]);

      const privilegedUserSession = await orchestrator.createSession(
        activatedPrivilegedUser,
      );

      const response = await fetch(
        `${webserver.getOrigin()}/api/v1/users/${defaultUser.username}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            cookie: `session_id=${privilegedUserSession.token}`,
          },
          body: JSON.stringify({
            username: "changedByPrivileged",
          }),
        },
      );

      expect(response.status).toBe(200);

      const responseBody = await response.json();

      expect(responseBody).toEqual({
        id: defaultUser.id,
        username: "changedByPrivileged",
        features: defaultUser.features,
        created_at: responseBody.created_at,
        updated_at: responseBody.updated_at,
      });

      expect(uuidVersion(responseBody.id)).toBe(4);
      expect(Date.parse(responseBody.created_at)).not.toBeNaN();
      expect(Date.parse(responseBody.updated_at)).not.toBeNaN();

      expect(responseBody.updated_at > responseBody.created_at).toBe(true);
    });
  });
});
