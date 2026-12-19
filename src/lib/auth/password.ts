import "server-only";
import bcrypt from "bcryptjs";
import { z } from "zod";

const hashRounds = 12;

export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Use 128 characters or fewer.");

export const hashPassword = (password: string) => bcrypt.hash(password, hashRounds);

export const verifyPassword = (password: string, passwordHash: string) =>
  bcrypt.compare(password, passwordHash);

/**
 * A real hash to compare against when the email is unknown, so a failed sign-in takes the
 * same time whether or not the account exists.
 */
export const decoyHash = "$2b$12$xVAwy/O3BFpGaT73r.4psue3XCE4WBWoipL4zN41WrBsNIcMceGna";
