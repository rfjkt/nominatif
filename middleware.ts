import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from './lib/auth/jwt';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protect dashboard and print routes
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/print') || (pathname.startsWith('/api') && !pathname.startsWith('/api/auth'))) {
    const token = req.cookies.get('accessToken')?.value;

    if (!token) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/login', req.url));
    }

    const payload = await verifyToken(token);
    
    if (!payload) {
      if (pathname.startsWith('/api')) {
        return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
      }
      return NextResponse.redirect(new URL('/login', req.url));
    }

    // Force password change if required (except on the profile page itself)
    if (payload.forcePasswordChange && pathname !== '/dashboard/settings/profile' && !pathname.startsWith('/api/auth')) {
      return NextResponse.redirect(new URL('/dashboard/settings/profile?force=1', req.url));
    }

    // Clone headers and inject user context for API routes
    const requestHeaders = new Headers(req.headers);
    
    // Safety check: Ensure values are simple strings (not stringified objects)
    const isMalformed = (val: any) => typeof val !== 'string' || val.includes('{') || val.length > 100;

    if (isMalformed(payload.userId)) {
      return NextResponse.redirect(new URL('/login', req.url));
    }

    requestHeaders.set('x-user-id', payload.userId);
    if (payload.roleId && !isMalformed(payload.roleId)) {
      requestHeaders.set('x-role-id', payload.roleId);
    }
    if (payload.satuanId && !isMalformed(payload.satuanId)) {
      requestHeaders.set('x-satuan-id', payload.satuanId);
    }

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  // Prevent logged in users from seeing login page
  if (pathname === '/login' || pathname === '/') {
    const token = req.cookies.get('accessToken')?.value;
    if (token) {
      const payload = await verifyToken(token);
      if (payload) {
        return NextResponse.redirect(new URL('/dashboard', req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
