import orchestrator from "tests/orchestrator.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

test("GET to /api/v1/status should return 200", async () => {
  const response = await fetch(`${webserver.getOrigin()}/api/v1/status`);

  expect(response.status).toBe(200);

  const responseBody = await response.json();
  expect(responseBody.updated_at).toBeDefined();

  const parsedUpdated = new Date(responseBody.updated_at).toISOString();

  expect(responseBody.updated_at).toEqual(parsedUpdated);
});

test("GET to /api/v1/databaseVersion should return empty", async () => {
  const response = await fetch(`${webserver.getOrigin()}/api/v1/status`);

  const responseBoby = await response.json();

  expect(responseBoby).toEqual({
    updated_at: responseBoby.updated_at,
    db_max_conn: responseBoby.db_max_conn,
    db_total_active_connections: responseBoby.db_total_active_connections,
  });
});

test("GET to /api/v1/databaseVersion should return 16", async () => {
  const userWithVersionFeature = await orchestrator.createUser({});
  await orchestrator.createActiveUser(userWithVersionFeature);
  const sessionUser = await orchestrator.createSession(userWithVersionFeature);
  orchestrator.addFeaturesToUser(userWithVersionFeature, ["read:status:all"]);

  const response = await fetch(`${webserver.getOrigin()}/api/v1/status`, {
    method: "GET",
    headers: {
      cookie: `session_id=${sessionUser.token}`,
    },
  });

  const responseBoby = await response.json();
  console.log(responseBoby);

  expect(responseBoby.db_version).toEqual("16.0");
});

test("GET to /api/v1/status should return -1", async () => {
  const response = await fetch(`${webserver.getOrigin()}/api/v1/status`);
  const responseBody = await response.json();

  expect(responseBody.db_max_conn).toEqual(100);
});

// test("GET to /api/v1/status should return 0", async () => {
//   const response = await fetch(`${webserver.getOrigin()}/api/v1/status`);
//   const responseBody = await response.json();

//   expect(responseBody.db_total_active_connections).toEqual(1);
// });
