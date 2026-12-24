import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

try { process.loadEnvFile('.env'); } catch { /* no .env file */ }
// Your public address, e.g. https://www.example.com. Set it before `npm run build` when you go live.
const site = process.env.SITE_URL || undefined;

export default defineConfig({
  site,
  output: 'server',
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  security: {
    checkOrigin: false, // src/middleware.ts does this against the real Host header
    allowedDomains: site ? [{ hostname: new URL(site).hostname }] : [],
  },
  devToolbar: { enabled: false },
  vite: { ssr: { external: ['better-sqlite3'] } },
});
