import email from "infra/email.js";
import database from "infra/database.js";
import webserver from "infra/webserver.js";
import user from "models/user.js";
import authorization from "models/authorization";
import { ForbiddenError } from "infra/errors";

const EXPIRATION_IN_MILISECONDS = 60 * 15 * 1000;

function getExpirationInMiliSeconds() {
  return EXPIRATION_IN_MILISECONDS;
}

async function sendEmailActivator(user, activationToken) {
  await email.sendEmail({
    from: "FinTab <contato@fintab.com.br>",
    to: user.email,
    subject: "Ative seu cadastro no FinTab",
    text: `${user.username} clique no link para ativar seu acesso:

    ${webserver.getOrigin()}/register/activate/${activationToken.id}

    `,
  });
}

async function create(userId) {
  const expiresAt = new Date(Date.now() + EXPIRATION_IN_MILISECONDS);

  return await runInsertQuery(userId, expiresAt);
}

async function runInsertQuery(userId, expiresAt) {
  const results = await database.query({
    text: `INSERT INTO user_activation_token (user_id, expires_at) VALUES ($1, $2) RETURNING *;`,
    values: [userId, expiresAt],
  });

  return results.rows[0];
}

async function findOneByUserId(userId) {
  const results = await database.query({
    text: `SELECT * FROM user_activation_token WHERE user_id = $1 LIMIT 1;`,
    values: [userId],
  });

  return results.rows[0];
}

async function findOneByTokenId(tokenId) {
  const results = await database.query({
    text: `SELECT *
            FROM user_activation_token
           WHERE expires_at > NOW()
             AND used_at IS NULL
             AND id = $1::uuid`,
    values: [tokenId],
  });

  return results.rows[0];
}

async function updateActivateAccount(tokenId) {
  const results = await database.query({
    text: `UPDATE
              user_activation_token
           SET used_at = timezone('utc', now()),
               updated_at = timezone('utc', now())
           WHERE id = $1
           RETURNING *`,
    values: [tokenId],
  });

  return results.rows[0];
}

async function activateUserByUserId(userId) {
  const userToActivate = await user.findOneById(userId);

  if (!authorization.can(userToActivate, "read:activation_token")) {
    throw new ForbiddenError({
      message: "You can not use this token anymore.",
      action: "Contact support!",
    });
  }

  const activateUser = await user.setFeatures(userId, [
    "create:session",
    "read:session",
    "update:user",
  ]);

  return activateUser;
}

const activation = {
  sendEmailActivator,
  create,
  findOneByUserId,
  findOneByTokenId,
  updateActivateAccount,
  activateUserByUserId,
  getExpirationInMiliSeconds,
};

export default activation;
