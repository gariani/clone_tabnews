const HTTP_SEC = process.env.NODE_ENV === "production" ? "https" : "http";

const HTTP_HOST =
  process.env.NODE_ENV === "production" ? "fintab.com.br" : "localhost";

const HTTP_PORT = process.env.NODE_ENV === "production" ? "" : "3000";

function getOrigin() {
  return `${HTTP_SEC}://${HTTP_HOST}${HTTP_PORT ? `:${HTTP_PORT}` : ""}`;
}

const webserver = {
  getOrigin,
};

export default webserver;
