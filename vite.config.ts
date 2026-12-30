import { defineConfig, type Plugin } from 'vitest/config';
import {
  MODEL_CACHE_VERSION,
  MODEL_IDS,
  MODEL_MANIFEST,
} from './src/render/modelManifest.ts';

const MODEL_FILES = [
  ...new Set(
    MODEL_IDS.flatMap((id) => [
      MODEL_MANIFEST[id].url,
      ...MODEL_MANIFEST[id].sidecars,
    ]),
  ),
].sort();

const PUBLIC_FILES = [
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/fonts/Fredoka.ttf',
  ...MODEL_FILES,
];

function shortHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function serviceWorker(): Plugin {
  return {
    name: 'it-empire-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set(['/', ...PUBLIC_FILES]);
      for (const fileName of Object.keys(bundle)) {
        files.add(`/${fileName}`);
      }
      const precache = [...files].sort();
      const hash = shortHash(JSON.stringify([MODEL_CACHE_VERSION, precache]));

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE_NAME = 'it-empire-${hash}';
const PRECACHE = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;

      return fetch(request).catch((error) => {
        if (request.mode === 'navigate') {
          return caches
            .match('/index.html', { ignoreVary: true })
            .then((page) => page ?? Promise.reject(error));
        }
        throw error;
      });
    }),
  );
});
`,
      });
    },
  };
}

export default defineConfig({
  plugins: [serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
