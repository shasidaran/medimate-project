import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { users } from './db/schema';
import { verifyToken } from './lib/auth';

export async function middleware(request: NextRequest) {
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204 });
  }

  const path = request.nextUrl.pathname;

  const isPublicAuth = request.method === 'POST' && [
    '/api/auth/guest',
    '/api/auth/login',
    '/api/auth/register',
  ].includes(path);
  const isPublicDoctors = path === '/api/cura/doctors' && request.method === 'GET';
  const isHealthCheck = path === '/api/health' && request.method === 'GET';
  const isCommunityGet =
    (path === '/api/community' || path.startsWith('/api/community/')) &&
    request.method === 'GET';
  const authHeader = request.headers.get('authorization');
  const requiresAuthentication =
    path.startsWith('/api/') &&
    !isPublicAuth &&
    !isPublicDoctors &&
    !isHealthCheck &&
    !isCommunityGet;

  if (requiresAuthentication || (isCommunityGet && authHeader !== null)) {
    if (!authHeader?.startsWith('Bearer ') || authHeader.length === 7) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      console.error('JWT verification failed for request:', path);
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    let user: { role: string | null } | undefined;
    try {
      [user] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, decoded.userId));
    } catch (error) {
      console.error('Failed to load authenticated user role:', error);
      return NextResponse.json({ message: 'Authentication could not be verified' }, { status: 500 });
    }

    if (!user) {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    const role = user.role;
    if (role !== 'patient' && role !== 'doctor' && role !== 'admin') {
      return NextResponse.json({ message: 'Account role is invalid' }, { status: 403 });
    }

    if ((path === '/api/admin' || path.startsWith('/api/admin/')) && role !== 'admin') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', decoded.userId);
    requestHeaders.set('x-is-guest', String(decoded.isGuest));
    requestHeaders.set('x-user-role', role);

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-user-id');
  requestHeaders.delete('x-is-guest');
  requestHeaders.delete('x-user-role');
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const runtime = 'nodejs';

export const config = {
  matcher: '/api/:path*',
};
