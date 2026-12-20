import retry from "async-retry";
import database from "infra/database.js";
import migrator from "models/migrator.js";
import users from "models/user.js";
import session from "models/session.js";
import email from "infra/email.js";
import activation from "models/activations.js";
import { randomUUID } from "node:crypto";
import webserver from "infra/webserver.js";

const emailHttpUrl = `http://${process.env.EMAIL_HTTP_HOST}:${process.env.EMAIL_HTTP_PORT}`;

const retryOptions = {
  retries: 100,
  maxTimeout: 1000,
};

async function waitForAllServices() {
  await waitForWebServer();
  await waitForEmailServer();

  async function waitForWebServer() {
    return retry(fetchStatusPage, retryOptions);

    async function fetchStatusPage() {
      const response = await fetch(`${webserver.getOrigin()}/api/v1/status`);
      if (response.status !== 200) {
        throw Error();
      }
    }
  }

  async function waitForEmailServer() {
    return retry(fetchEmailPage, retryOptions);

    async function fetchEmailPage() {
      const response = await fetch(emailHttpUrl);
      if (response.status !== 200) {
        throw Error();
      }
    }
  }
}

async function clearDatabase() {
  await database.query(
    "drop schema if exists public cascade; create schema if not exists public;",
  );
}

async function runPendingMigrations() {
  await migrator.runPendingMigrations();
}

async function createUser(userData = {}) {
  return await users.create({
    username: userData.username || `test-${randomUUID()}`.slice(0, 30),
    email: userData.email || `test-${randomUUID()}@example.com`.slice(0, 254),
    password: userData.password || "standard_password",
    features: userData.features || [],
  });
}

async function createSession(user) {
  return await session.create(user);
}

async function sendEmail(message) {
  await email.sendEmail(message);
}

async function clearEmail() {
  await email.clearEmail();
}

async function getLastEmail() {
  const emailListResponse = await fetch(`${emailHttpUrl}/messages`);
  const emailListBody = await emailListResponse.json();
  const lastEmailItem = emailListBody.at(-1);

  if (!lastEmailItem) {
    return null;
  }

  const emailTextResponse = await fetch(
    `${emailHttpUrl}/messages/${lastEmailItem.id}.plain`,
  );
  lastEmailItem.text = await emailTextResponse.text();

  return lastEmailItem;
}

function extractUUID(text) {
  const match = text.match(/[0-9a-fA-F-]{36}/);
  return match ? match[0] : null;
}

async function createActiveUser(user) {
  return await activation.activateUserByUserId(user.id);
}

async function addFeaturesToUser(userObject, features) {
  const updatedUser = await users.addFeatures(userObject.id, features);
  return updatedUser;
}

const orchestrator = {
  waitForAllServices,
  clearDatabase,
  runPendingMigrations,
  createUser,
  createSession,
  sendEmail,
  clearEmail,
  getLastEmail,
  extractUUID,
  createActiveUser,
  addFeaturesToUser,
};

export default orchestrator;
