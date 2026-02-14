import crypto from "crypto";

export function generateSecretCode(): string {
  return crypto.randomBytes(16).toString("hex");
}
