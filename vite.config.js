import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { MAX_PHOTO_WIDTH, MIN_PHOTO_WIDTH, PHOTO_ASSET_IDS } from './src/data/photoLayout.js';

const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLocalSave(request) {
  if (!loopback.has(request.socket.remoteAddress)) return false;
  try {
    const origin = new URL(request.headers.origin);
    return localHosts.has(origin.hostname) && origin.host === request.headers.host;
  } catch {
    return false;
  }
}

function parseLayout(body) {
  const { profile, photos } = JSON.parse(body) ?? {};
  if (!['portrait', 'landscape'].includes(profile) || !photos || typeof photos !== 'object'
    || Object.keys(photos).length !== PHOTO_ASSET_IDS.length) throw new Error('Invalid photo layout.');
  const positions = Object.fromEntries(PHOTO_ASSET_IDS.map(day => {
    if (!Object.hasOwn(photos, day)) throw new Error('A photo is missing.');
    const { x, y, width } = photos[day] ?? {};
    if (![x, y, width].every(Number.isFinite) || x < 0 || x > 1 || y < 0 || y > 1
      || width < MIN_PHOTO_WIDTH || width > MAX_PHOTO_WIDTH) throw new Error('A photo position or size is invalid.');
    return [day, { x, y, width }];
  }));
  return { profile, positions };
}

function photoLayoutEditor() {
  return {
    name: 'local-photo-layout-editor',
    configureServer(server) {
      const destination = join(server.config.publicDir, 'photo-layout.json');
      server.middlewares.use(server.config.base + '__photo-layout', async (request, response) => {
        const reply = (status, result) => {
          response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          response.end(JSON.stringify(result));
        };
        if (request.method !== 'POST') return reply(405, { error: 'This endpoint only saves photo layouts.' });
        if (!isLocalSave(request)) return reply(403, { error: 'Open the Vite preview at localhost to save.' });
        if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
          return reply(415, { error: 'Expected a JSON photo layout.' });
        }

        let layout;
        try {
          let body = '';
          for await (const chunk of request) {
            body += chunk.toString();
            if (body.length > 4096) return reply(413, { error: 'The layout is too large.' });
          }
          layout = parseLayout(body);
        } catch {
          return reply(400, { error: 'The layout contains invalid photo positions or sizes.' });
        }

        const temporary = join(server.config.publicDir, '.photo-layout-' + randomUUID());
        try {
          const current = JSON.parse(readFileSync(destination, 'utf8'));
          current[layout.profile] = layout.positions;
          writeFileSync(temporary, JSON.stringify(current, null, 2) + '\n', { flag: 'wx' });
          renameSync(temporary, destination);
          return reply(200, { photos: layout.positions });
        } catch (error) {
          rmSync(temporary, { force: true });
          server.config.logger.error('Could not save the photo layout: ' + error.message);
          return reply(500, { error: 'Could not write public/photo-layout.json.' });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), photoLayoutEditor()],
  base: '/PuzzledPintGals/',
  server: { watch: { ignored: [
    '**/public/photo-layout.json',
    '**/public/.photo-layout-*',
    '**/public/data/memory-captions.json',
    '**/public/data/calendar-photos.json',
  ] } },
});
