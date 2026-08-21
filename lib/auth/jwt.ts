import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback_secret_for_development'
);

export interface CustomJWTPayload extends JWTPayload {
  userId: string;
  roleId?: string;
  satuanId?: string;
  permissions?: string[];
  sessionId: string;
}

export async function signJWT(payload: CustomJWTPayload, expiresIn: string | number): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<CustomJWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as CustomJWTPayload;
  } catch (error) {
    return null;
  }
}
