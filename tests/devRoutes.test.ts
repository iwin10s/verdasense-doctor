import { readdirSync } from 'node:fs';
import path from 'node:path';

import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
  PHASE_PRODUCTION_SERVER,
} from 'next/constants';

import nextConfig from '@/next.config';

// The dev-only rule (architecture §8): /dev routes exist on the dev server only.
describe('dev-only routes never ship', () => {
  it('production build and server do not treat page.dev.tsx as a page', () => {
    for (const phase of [PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER]) {
      const ext = nextConfig(phase).pageExtensions ?? [];
      expect(ext).not.toContain('dev.tsx');
      expect(ext).toContain('tsx');
    }
  });
  it('the dev server does', () => {
    expect(nextConfig(PHASE_DEVELOPMENT_SERVER).pageExtensions).toContain('dev.tsx');
  });
  it('every route file under app/dev is a page.dev.tsx (a plain page.tsx would ship)', () => {
    const root = path.join(process.cwd(), 'app/dev');
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (
          /^(page|route|layout|loading|error|not-found|template|default)\.[^/]+$/.test(e.name)
        )
          pages.push(path.relative(root, full));
      }
    };
    walk(root);
    expect(pages.length).toBeGreaterThan(0);
    for (const p of pages) expect(p).toMatch(/(^|\/)page\.dev\.tsx$/);
  });
  it('the build folder can be redirected (NEXT_DIST_DIR), default .next', () => {
    const before = process.env.NEXT_DIST_DIR;
    delete process.env.NEXT_DIST_DIR;
    expect(nextConfig(PHASE_PRODUCTION_BUILD).distDir).toBe('.next');
    process.env.NEXT_DIST_DIR = '.next-sandbox';
    expect(nextConfig(PHASE_PRODUCTION_BUILD).distDir).toBe('.next-sandbox');
    if (before === undefined) delete process.env.NEXT_DIST_DIR;
    else process.env.NEXT_DIST_DIR = before;
  });
});

describe('e2e servers use their own build folders', () => {
  it('playwright webServers set NEXT_DIST_DIR to .next-e2e and .next-e2e-dev', async () => {
    const { default: config } = await import('@/playwright.config');
    const servers = Array.isArray(config.webServer) ? config.webServer : [config.webServer!];
    expect(servers.map((s) => s.env?.NEXT_DIST_DIR)).toEqual(['.next-e2e', '.next-e2e-dev']);
  });
});
