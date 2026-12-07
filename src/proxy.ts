import { NextResponse, type NextRequest } from 'next/server';
import { getCatalog } from '@/lib/commerce';
import { env } from '@/lib/env';
import { withoutFeedback } from '@/lib/feedback-cookie';
import { paymentMode } from '@/lib/payment';
import { productRedirects, type ProductOptions } from '@/lib/product-redirects';
import { publishedContent } from '@/lib/content';
import { cachedRedirectLookup, redirectSource, type RedirectSource } from '@/lib/redirects';
import { securityHeaders } from '@/lib/security-headers';

// The admin and the content editor are for staff only and never appear in search results.
export const isStaffPath = (pathname: string) => /^\/(admin|content)(\/|$)/.test(pathname);

// The new address keeps the visitor's own query string, added to any the redirect sets.
function redirectUrl(to: string, request: NextRequest) {
  const url = new URL(to, request.url);
  request.nextUrl.searchParams.forEach((value, key) => url.searchParams.append(key, value));
  return url;
}

async function respond(
  request: NextRequest,
  findRedirect: ReturnType<typeof cachedRedirectLookup>,
  findProductRedirect: ReturnType<typeof productRedirects>,
) {
  const redirect = await findRedirect(request.nextUrl.pathname);
  if (redirect) {
    return NextResponse.redirect(redirectUrl(redirect.to, request), redirect.permanent ? 301 : 302);
  }
  const product = await findProductRedirect(new URL(request.url));
  return product ? NextResponse.redirect(product, 301) : withoutFeedback(request);
}

export function createProxy(
  source: RedirectSource,
  headers: Record<string, string>,
  optionsOf: ProductOptions = async () => null,
) {
  const findRedirect = cachedRedirectLookup(source);
  const findProductRedirect = productRedirects(optionsOf);

  return async function handle(request: NextRequest): Promise<NextResponse> {
    const response = await respond(request, findRedirect, findProductRedirect);
    for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    if (isStaffPath(request.nextUrl.pathname)) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return response;
  };
}

const handle = createProxy(
  redirectSource(() => publishedContent('redirect')),
  securityHeaders(env.APP_ENV, {
    isDev: process.env.NODE_ENV === 'development',
    cardPayments: paymentMode(env).kind === 'card',
    apiOrigin: env.API_URL && new URL(env.API_URL).origin,
  }),
  async (handle) => (await getCatalog().getProductByHandle(handle))?.options ?? null,
);

export function proxy(request: NextRequest) {
  return handle(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
