import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ADMIN_ROLES = new Set(['superadmin', 'admin_municipal', 'consultor_ecotraffic']);
const OFFLINE_SESSION_COOKIE = 'tarify_offline_session';

function decodeBase64Url(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyOfflineAdminCookie(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = process.env.TARIFY_OFFLINE_SECRET;
  if (!secret || secret.length < 16) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = decodeBase64Url(sig);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(encoded)
    );
    if (!isValid) return false;

    const payloadJson = new TextDecoder().decode(decodeBase64Url(encoded));
    const parsed = JSON.parse(payloadJson) as { role?: string; exp?: number };
    if (!parsed.exp || parsed.exp < Date.now()) return false;
    return Boolean(parsed.role && ADMIN_ROLES.has(parsed.role));
  } catch (err) {
    console.error(
      JSON.stringify({
        level: 'error',
        scope: 'middleware:verifyOfflineAdminCookie',
        message: err instanceof Error ? err.message : String(err),
        ts: new Date().toISOString(),
      })
    );
    return false;
  }
}

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export async function middleware(request: NextRequest) {
  // Edge Runtime compatible (Web API btoa, sin Node Buffer)
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  // Next.js 14 App Router lee Content-Security-Policy del request header para inyectar nonce en <script>
  requestHeaders.set('Content-Security-Policy', csp);

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set('Content-Security-Policy', csp);

  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');

  if (process.env.TARIFY_OFFLINE_MODE === 'true') {
    if (isAdminRoute) {
      const token = request.cookies.get(OFFLINE_SESSION_COOKIE)?.value;
      const authorized = await verifyOfflineAdminCookie(token);
      if (!authorized) {
        const redirectRes = NextResponse.redirect(new URL('/', request.url));
        redirectRes.headers.set('Content-Security-Policy', csp);
        return redirectRes;
      }
    }
    return response;
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          response.headers.set('Content-Security-Policy', csp);
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          response.headers.set('Content-Security-Policy', csp);
          response.cookies.set({ name, value: '', ...options });
        },
      },
    });

    const {
      data: { user },
    } = await Promise.race([
      supabase.auth.getUser(),
      new Promise<{ data: { user: null } }>((resolve) =>
        setTimeout(() => resolve({ data: { user: null } }), 1500)
      ),
    ]);

    if (isAdminRoute) {
      if (!user) {
        const redirectRes = NextResponse.redirect(new URL('/', request.url));
        redirectRes.headers.set('Content-Security-Policy', csp);
        return redirectRes;
      }

      const { data: profile } = await Promise.race([
        supabase.from('profiles').select('role, is_active').eq('id', user.id).single(),
        new Promise<{ data: null }>((resolve) => setTimeout(() => resolve({ data: null }), 1500)),
      ]);

      if (!profile || profile.is_active === false || !ADMIN_ROLES.has(profile.role)) {
        const redirectRes = NextResponse.redirect(new URL('/', request.url));
        redirectRes.headers.set('Content-Security-Policy', csp);
        return redirectRes;
      }
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        level: 'error',
        scope: 'middleware',
        message: err instanceof Error ? err.message : String(err),
        ts: new Date().toISOString(),
      })
    );
    if (isAdminRoute) {
      const redirectRes = NextResponse.redirect(new URL('/', request.url));
      redirectRes.headers.set('Content-Security-Policy', csp);
      return redirectRes;
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
