import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { cookies } from 'next/headers';
import { getOfflineDataDir } from './offline-store';
import { logError } from '@/lib/logger';
import type { Profile, UserRole } from '@/types/database';

export const OFFLINE_SESSION_COOKIE = 'tarify_offline_session';

export interface OfflineSessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  organization: string;
  tenantId: string;
  exp: number;
}

function getOrCreateSecret(): string {
  if (process.env.TARIFY_OFFLINE_SECRET && process.env.TARIFY_OFFLINE_SECRET.length >= 16) {
    return process.env.TARIFY_OFFLINE_SECRET;
  }
  const secretPath = path.join(getOfflineDataDir(), '.session-secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const dir = path.dirname(secretPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, 'utf-8');
    return generated;
  } catch (err) {
    logError('offline-auth:secretFallback', err);
    // Fallback efímero en memoria por proceso si el disco no admite escritura
    return process.pid.toString(16).padStart(32, '0');
  }
}

export function signOfflineSession(profile: Profile): string {
  const payload: OfflineSessionPayload = {
    userId: profile.id,
    email: profile.email,
    role: profile.role,
    organization: profile.organization,
    tenantId: profile.tenant_id || 'tenant-gams-sucre',
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOrCreateSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOfflineSessionToken(token: string | undefined): OfflineSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getOrCreateSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as OfflineSessionPayload;
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch (err) {
    logError('offline-auth:parseToken', err);
    return null;
  }
}

export function setOfflineSessionCookie(profile: Profile): void {
  const token = signOfflineSession(profile);
  const store = cookies();
  store.set({
    name: OFFLINE_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export function clearOfflineSessionCookie(): void {
  const store = cookies();
  store.set({
    name: OFFLINE_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function getOfflineSessionFromCookies(): OfflineSessionPayload | null {
  const store = cookies();
  const token = store.get(OFFLINE_SESSION_COOKIE)?.value;
  return verifyOfflineSessionToken(token);
}
