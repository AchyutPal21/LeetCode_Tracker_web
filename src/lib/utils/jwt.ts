import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

export interface ExtensionTokenPayload {
  userId: string;
  type: "extension";
}

export function signExtensionToken(userId: string): string {
  return jwt.sign(
    { userId, type: "extension" } satisfies ExtensionTokenPayload,
    JWT_SECRET,
    { expiresIn: "30d" }
  );
}

export function verifyExtensionToken(token: string): ExtensionTokenPayload | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as ExtensionTokenPayload;
    if (payload.type !== "extension") return null;
    return payload;
  } catch {
    return null;
  }
}
