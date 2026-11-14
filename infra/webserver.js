const HTTP_SEC = process.env.NODE_ENV === "production" ? "https" : "http";
const HTTP_HOST =
  process.env.NODE_ENV === "production" ? "fintab.com.br" : "localhost";

function getOrigin() {
  return `${HTTP_SEC}://${HTTP_HOST}`;
}

const webserver = {
  getOrigin,
};

export default webserver;
