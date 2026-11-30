/**
 * Regenerates `src/data/brand-paths.ts` from the `simple-icons` package.
 *
 * The workspace only needs the marks it actually renders, so they are
 * vendored as plain path data rather than shipping a 5 MB icon package to the
 * browser. Run this only when a platform is added:
 *
 *   npm install --no-save simple-icons
 *   node scripts/extract-brand-paths.mjs
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const simpleIcons = require('simple-icons');

/** Every platform whose brand mark the workspace renders. */
const SLUGS = [
  'github', 'gitlab', 'gitea', 'instagram', 'x', 'discord', 'youtube',
  'youtubemusic', 'twitch', 'tiktok', 'reddit', 'spotify', 'applemusic',
  'soundcloud', 'mixcloud', 'bandcamp', 'lastdotfm', 'vimeo', 'telegram',
  'signal', 'facebook', 'pinterest', 'bluesky', 'snapchat', 'threads',
  'mastodon', 'kofi', 'patreon', 'paypal', 'substack', 'medium', 'dribbble',
  'behance', 'figma', 'notion', 'obsidian', 'trello', 'bilibili',
  'sinaweibo', 'steam', 'linktree', 'googlechrome', 'firefox', 'deno',
];

const paths = {};
const missing = [];

for (const slug of SLUGS) {
  const key = `si${slug[0].toUpperCase()}${slug.slice(1)}`;
  const icon = simpleIcons[key];
  if (icon?.path) {
    paths[slug] = icon.path;
  } else {
    missing.push(slug);
  }
}

if (missing.length) {
  console.error(`Missing brand marks: ${missing.join(', ')}`);
  process.exitCode = 1;
}

const header = `/**
 * Brand mark path data.
 *
 * Extracted from the \`simple-icons\` package (MIT, https://simpleicons.org)
 * and vendored here so the workspace carries only the marks it actually
 * renders. Every path is on the standard 24-unit grid and is filled with
 * \`currentColor\`.
 *
 * Regenerate with:
 *   node scripts/extract-brand-paths.mjs
 */
export const BRAND_PATHS: Record<string, string> = {
`;

const body = Object.entries(paths)
  .map(([slug, path]) => `  '${slug}':\n    '${path}',`)
  .join('\n');

writeFileSync('src/data/brand-paths.ts', `${header}${body}\n};\n`);
console.log(`Wrote ${Object.keys(paths).length} brand marks to src/data/brand-paths.ts`);
