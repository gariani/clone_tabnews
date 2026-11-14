import { config } from "dotenv";

config({ path: ".env.development" });

console.log("JEST SETUP:", process.env.EMAIL_SMTP_HOST);
