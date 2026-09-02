import nodemailer from "nodemailer";
import { env } from "./env";

export const mailer = nodemailer.createTransport({
  host: env.emailHost,
  port: env.emailPort,
  secure: false,
  auth: {
    user: env.emailUser,
    pass: env.emailPassword
  },
  connectionTimeout: 3_000,
  greetingTimeout: 3_000,
  socketTimeout: 5_000
});
