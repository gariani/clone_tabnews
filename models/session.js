import crypto from "node:crypto";
import database from "infra/database.js";

function getExpiration() {
  return 30 * 24 * 60 * 60 * 1000;
}

async function create(user) {
  if (!user?.id) {
    throw new Error("session.create() requires a user object with an id.");
  }

  const token = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date(Date.now() + getExpiration());

  return runInsertQuery(token, user.id, expiresAt);
}

async function runInsertQuery(token, userId, expiresAt) {
  const results = await database.query({
    text: `INSERT INTO
              sessions (token, user_id, expires_at)
           VALUES
              ($1, $2, $3)
           RETURNING *;
          `,
    values: [token, userId, expiresAt],
  });

  return results.rows[0];
}

async function runSelectQuery(token) {
  const results = await database.query({
    text: `SELECT * FROM sessions WHERE token = $1 AND expires_at > NOW() LIMIT 1;`,
    values: [token],
  });
  if (results.rowCount > 0) {
    return results.rows[0];
  }

  return null;
}

async function renew(sessionId) {
  const expiresAt = new Date(Date.now() + getExpiration());

  async function runUpdateQuery(sessionId, expiresAt) {
    const results = await database.query({
      text: `UPDATE sessions SET expires_at = $2, updated_at = NOW() WHERE id = $1 RETURNING *;`,
      values: [sessionId, expiresAt],
    });

    return results.rows[0];
  }

  return await runUpdateQuery(sessionId, expiresAt);
}

async function findOneValidByToken(token) {
  return runSelectQuery(token);
}

async function expireSessionById(sessionId) {
  async function runUpdateQuery(sessionId) {
    const results = await database.query({
      text: `UPDATE sessions
             SET expires_at = expires_at - interval '1 year', updated_at = NOW()
             WHERE id = $1
             RETURNING *;`,
      values: [sessionId],
    });

    if (results.rowCount > 0) {
      return results.rows[0];
    }

    return null;
  }

  return runUpdateQuery(sessionId);
}

const session = {
  create,
  getExpiration,
  findOneValidByToken,
  renew,
  expireSessionById,
};

export default session;
