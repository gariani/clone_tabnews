import nodemailer from "nodemailer";
import { ServiceError } from "infra/errors.js";

const emailHttpURL = `http://${process.env.EMAIL_HTTP_HOST}:${process.env.EMAIL_HTTP_PORT}`;

const transported = nodemailer.createTransport({
  host: process.env.EMAIL_SMTP_HOST,
  port: process.env.EMAIL_SMTP_PORT,
  auth: {
    user: process.env.EMAIL_SMTP_USER,
    pass: process.env.EMAIL_SMTP_PASS,
  },
  secure: process.env.NODE_ENV === "production" ? true : false,
});

async function clearEmail() {
  await fetch(`${emailHttpURL}/messages`, { method: "DELETE" });
}

async function sendEmail(email) {
  try {
    await transported.sendMail(email);
  } catch (error) {
    throw new ServiceError({
      message: "It has not been possible to send the email.",
      action: "Check for the email service",
    });
  }
}

async function getEmails() {
  const response = await fetch(`${emailHttpURL}/messages`);

  return response.json();
}

async function getLastEmail() {
  const emails = await getEmails();

  const lastEmail = emails.at(-1);

  if (!lastEmail) {
    throw new Error("No emails found");
  }

  const response = await fetch(`${emailHttpURL}/messages/${lastEmail.id}.json`);

  return response.json();
}

const email = { sendEmail, clearEmail, getLastEmail, emailHttpURL };

export default email;
