import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { PublicUser, UserRole } from "./types";
import { db } from "./db";

export const SESSION_COOKIE_NAME = "bto303_session";

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("node setup.cjs komutunu çalıştırın.");
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role: payload.role as UserRole,
      name: String(payload.name),
    };
  } catch {
    return null;
  }
}

/**
 * Sunucu bileşenlerinde ve API rotalarında aktif kullanıcıyı veri tabanından doğrulayarak döndürür.
 * Kullanıcı silinmişse veya rolü değişmişse her zaman veri tabanındaki güncel durumu esas alır.
 */
export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await db.getUserById(payload.userId);
    if (!user) return null;

    const { passwordHash: _omitted, ...publicUser } = user;
    return publicUser;
  } catch {
    return null;
  }
}

export async function requireAuthApi(): Promise<
  { user: PublicUser; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Bu işlem için giriş yapmanız gerekiyor." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireTeacherApi(): Promise<
  { user: PublicUser; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  const auth = await requireAuthApi();
  if (auth.error) return auth;
  if (auth.user.role !== "teacher") {
    return {
      error: NextResponse.json(
        { error: "Yetkisiz erişim: Bu işlem yalnızca öğretmenler içindir." },
        { status: 403 }
      ),
    };
  }
  return { user: auth.user };
}
