import { auth } from './auth';

const adminSections = ['tratamientos', 'parcelas', 'cultivos', 'inventario/envases', 'inventario/recepcion', 'productos/create', 'productos/envases', 'usuarios'];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const origin = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? req.nextUrl.origin;
  const session = req.auth;
  const publicPage = pathname === '/' || pathname === '/login';

  if (!session && !publicPage) return Response.redirect(new URL('/login', origin));
  if (session && publicPage) return Response.redirect(new URL('/dashboard', origin));

  const requiresAdmin = adminSections.some(section => {
    const prefix = `/dashboard/${section}`;
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
  });
  const isProductEdit = /^\/dashboard\/productos\/[^/]+\/edit(?:\/|$)/.test(pathname);
  if ((requiresAdmin || isProductEdit) && session?.user.role !== 'admin') {
    return Response.redirect(new URL('/nopermitido', origin));
  }
});

export const config = {
  matcher: ['/dashboard/:path*', '/((?!api|_next/static|_next/image|.*\\..*).*)'],
};
