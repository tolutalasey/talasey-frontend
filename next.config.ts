import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL || 'http://localhost:4000';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  trailingSlash: true,
  // Room for the contact form's photos (up to five of 5 MB each), through the proxy too.
  experimental: {
    serverActions: { bodySizeLimit: '26mb' },
    proxyClientMaxBodySize: '26mb',
  },
  // Search engines and link previews get the whole page at once, with title, description and
  // canonical in <head> and a real 404 for an unknown product. Shoppers get the fast shell first.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|PerplexityBot/i,
  images: {
    formats: ['image/avif', 'image/webp'],
    localPatterns: [
      { pathname: '/uploads/**' },
      { pathname: '/media/**' },
      { pathname: '/images/**' },
    ],
    // Video stills, and Knowledge Hub covers still on the current site until they are moved.
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
      { protocol: 'https', hostname: 'talasey.co.uk', pathname: '/wp-content/uploads/**' },
    ],
  },
  // Brand pages are gone and project pages are hidden for launch; each sends people to the
  // closest product page instead.
  async redirects() {
    const brands: Record<string, string> = {
      vitripiazza: '/porcelain-paving/',
      'natural-paving': '/natural-stone-paving/',
      piranha: '/composite-decking/',
      pavetuf: '/paving-jointing/',
      luxigraze: '/artificial-grass/',
    };
    const projects: Record<string, string> = {
      'new-patio': '/paving/',
      'composite-deck': '/composite-decking/',
      'shade-and-shelter': '/pergolas/',
      'garden-room': '/garden-rooms/',
    };
    return [
      ...Object.entries(brands).map(([slug, destination]) => ({
        source: `/brands/${slug}/`,
        destination,
        permanent: true,
      })),
      { source: '/brands/:path*', destination: '/', permanent: true },
      ...Object.entries(projects).map(([slug, destination]) => ({
        source: `/projects/${slug}/`,
        destination,
        permanent: false,
      })),
      { source: '/projects/:path*', destination: '/inspiration/', permanent: false },
    ];
  },
  // Photos and PDFs uploaded in the admin are stored by the API and served through the site's own
  // domain; /media/ addresses always give the latest version of a file.
  async rewrites() {
    return [
      { source: '/uploads/:name', destination: `${apiUrl}/uploads/:name` },
      { source: '/media/:id/:name', destination: `${apiUrl}/media/:id/:name` },
    ];
  },
};

export default nextConfig;
