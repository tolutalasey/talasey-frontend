import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { StaticRedirectSource } from '@/lib/redirects';
import { createProxy } from './proxy';

const handle = createProxy(
  new StaticRedirectSource([
    { from: '/porcelain-tiles.html', to: '/porcelain-paving/', permanent: true },
    { from: '/winter-sale', to: '/offers/', permanent: false },
  ]),
  { 'X-Content-Type-Options': 'nosniff' },
  async (handle) =>
    ({
      'anno-lite-porcelain-paving': [{ title: 'Colour', values: ['Pearl', 'Grey', 'Buff'] }],
      'rok-porcelain-cladding': [{ title: 'Colour', values: ['White', 'Grey'] }],
      'graphite-sandstone-paving': [{ title: 'Size', values: ['600 x 600 mm'] }],
    })[handle] ?? null,
);

const get = (path: string) => handle(new NextRequest(`http://localhost:3000${path}`));

describe('proxy', () => {
  it('sends old addresses to their new page with a permanent redirect, keeping the query', async () => {
    const response = await get('/porcelain-tiles.html?utm_source=pinterest');
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/porcelain-paving/?utm_source=pinterest',
    );
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('uses a temporary redirect when the move is not permanent', async () => {
    expect((await get('/winter-sale')).status).toBe(302);
  });

  it('lets every other request through with the security headers', async () => {
    const response = await get('/porcelain-paving/');
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('sends ?colour= on a range page to that colour page, keeping the rest of the query', async () => {
    const response = await get('/products/anno-lite-porcelain-paving/?colour=grey&size=600');
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/products/anno-lite-porcelain-paving/grey/?size=600',
    );
  });

  it('leaves a colour the product does not come in to the page', async () => {
    const response = await get('/products/anno-lite-porcelain-paving/?colour=purple');
    expect(response.headers.get('location')).toBeNull();
  });

  it('sends a merged listing to the colour page it became', async () => {
    const response = await get('/products/rok-white-porcelain-cladding/');
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/products/rok-porcelain-cladding/white/',
    );
  });

  it('opens an old colour listing that has its own product again', async () => {
    const response = await get('/products/graphite-sandstone-paving/');
    expect(response.headers.get('location')).toBeNull();
  });

  it('opens an old colour listing when the combined listing is not on the shop', async () => {
    const response = await get('/products/harvest-sandstone-paving/');
    expect(response.headers.get('location')).toBeNull();
  });
});
