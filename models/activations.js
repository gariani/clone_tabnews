import email from "infra/email";
import database from "infra/database";
import webserver from "infra/webserver";

const EXPIRATION_IN_MILISECONDS = 60 * 15 * 1000;

async function sendEmailActivator(user, activationToken) {
  await email.sendEmail({
    from: "FinTab <contato@fintab.com.br>",
    to: user.email,
    subject: "Ative seu cadastro no FinTab",
    text: `${user.username} clique no link para ativar seu acesso:

    ${webserver.getOrigin()}/cadastro/ativar/${activationToken.id}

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

const activation = {
  sendEmailActivator,
  create,
  findOneByUserId,
};

export default activation;
