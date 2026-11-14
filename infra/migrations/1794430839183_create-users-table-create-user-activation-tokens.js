/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable("user_activation_token", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    used: {
      type: "boolean",
      notNull: true,
      default: false,
    },
    used_at: {
      type: "timestamptz",
      notNull: false,
    },
    user_id: {
      type: "uuid",
      notNull: true,
    },
    expires_at: {
      type: "timestamptz",
      notNull: true,
    },
  });
};

exports.down = (pgm) => {};
