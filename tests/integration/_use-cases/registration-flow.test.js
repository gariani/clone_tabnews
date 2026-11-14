import orchestrator from "tests/orchestrator.js";
import activation from "models/activations.js";

beforeAll(async () => {
  console.log("1. Waiting for services...");
  await orchestrator.waitForAllServices();
  console.log("2. Services ready!");

  console.log("3. Clearing database...");
  await orchestrator.clearDatabase();
  console.log("4. Database cleared!");

  console.log("5. Running migrations...");
  await orchestrator.runPendingMigrations();
  console.log("6. Migrations completed!");
}, 30000);

describe("Use case: Registration Flow (all successful)", () => {
  let createUserResponseBody;

  test("Create user account", async () => {
    const createUserResponse = await fetch(
      "http://localhost:3000/api/v1/users",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "RegistrationFlow",
          features: ["read:activation_token"],
          email: "registration.flow@curso.dev",
          password: "RegistrationFlowPassword",
        }),
      },
    );
    expect(createUserResponse.status).toBe(201);

    createUserResponseBody = await createUserResponse.json();

    expect(createUserResponseBody).toEqual({
      id: createUserResponseBody.id,
      username: "RegistrationFlow",
      features: ["read:activation_token"],
      email: "registration.flow@curso.dev",
      password: createUserResponseBody.password,
      updated_at: createUserResponseBody.updated_at,
      created_at: createUserResponseBody.created_at,
    });
  });

  test("Receive activiation email", async () => {
    const lastEmail = await orchestrator.getLastEmail();

    const activationToken = await activation.findOneByUserId(
      createUserResponseBody.id,
    );

    console.log(lastEmail);

    expect(lastEmail.sender).toBe("<contato@fintab.com.br>");
    expect(lastEmail.recipients[0]).toBe("<registration.flow@curso.dev>");
    expect(lastEmail.subject).toBe("Ative seu cadastro no FinTab");
    expect(lastEmail.text).toContain("RegistrationFlow");
    expect(lastEmail.text).toContain(`${activationToken.id}`);
  });

  test("Activate account", async () => {});
  test("Login", async () => {});
  test("Get user information", async () => {});
});
