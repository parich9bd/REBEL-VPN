import { NextRequest, NextResponse } from 'next/server';

// This is an optimistic cookie-presence check only; the backend remains the
// session authority and the dashboard verifies it through /auth/me.
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/dashboard') && !request.cookies.has('rebel_session')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/dashboard/:path*'] };
