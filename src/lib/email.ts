import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { appName } from "@/constants/app";

export type EmailMessage = { to: string | string[]; subject: string; text: string; html: string };

let transporter: Transporter | null | undefined;

/** Builds the SMTP transport once from SMTP_* variables, or null when they are not set. */
const getTransporter = () => {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transporter = null;
    return transporter;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
      : undefined,
  });
  return transporter;
};

export const isEmailConfigured = () => Boolean(process.env.SMTP_HOST);

/**
 * Sends an email and reports whether it went out. Never throws: a mail outage must not
 * break the action that triggered it, and the caller decides what to show instead.
 */
export const sendEmail = async (message: EmailMessage): Promise<boolean> => {
  const transport = getTransporter();
  if (!transport) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[email] SMTP is not configured. Would send "${message.subject}" to ${String(message.to)}:\n${message.text}`,
      );
    }
    return false;
  }
  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || `${appName} <no-reply@example.com>`,
      ...message,
    });
    return true;
  } catch (error) {
    console.error("[email] Sending failed:", error instanceof Error ? error.message : error);
    return false;
  }
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** A minimal, accessible HTML email with one optional button. */
export const emailLayout = (
  heading: string,
  paragraphs: string[],
  action?: { label: string; url: string },
) => {
  const body = paragraphs
    .map((text) => `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`)
    .join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#0b5566;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(action.label)}</a></p><p style="margin:0 0 16px;font-size:13px;color:#555">If the button does not work, paste this link into your browser:<br>${escapeHtml(action.url)}</p>`
    : "";
  return `<!doctype html><html lang="en"><body style="margin:0;padding:24px;font-family:system-ui,sans-serif;line-height:1.5;color:#1a1a1a"><div style="max-width:560px;margin:0 auto"><h1 style="font-size:20px;margin:0 0 16px">${escapeHtml(heading)}</h1>${body}${button}<p style="margin:32px 0 0;font-size:12px;color:#777">${escapeHtml(appName)}</p></div></body></html>`;
};

/** The public base URL for links in emails. */
export const appUrl = () =>
  (process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
