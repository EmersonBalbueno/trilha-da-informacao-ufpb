/**
 * sw.js — Service Worker 100% Offline-First (PWA)
 * Trilha da Informação — Biblioteconomia (UFPB)
 * Autoria: BALBUENO — Emerson Balbueno Teles
 */

const CACHE_VERSION = 'trilha-info-ufpb-v5.9.2-pix';

const APP_SHELL = [
  './',
  './index.html',
  './pix-config.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg',
];

const OPTIONAL_BG_ASSETS = [
  './backgrounds/bg-inicio.jpg',
  './bg-inicio.jpg',
  './backgrounds/bg-inicio.jpeg',
  './bg-inicio.jpeg',
  './backgrounds/bg-inicio.png',
  './bg-inicio.png',
  './backgrounds/bg-inicio.webp',
  './bg-inicio.webp',
  './backgrounds/bg-configurar.jpg',
  './bg-configurar.jpg',
  './backgrounds/bg-configurar.jpeg',
  './bg-configurar.jpeg',
  './backgrounds/bg-configurar.png',
  './bg-configurar.png',
  './backgrounds/bg-configurar.webp',
  './bg-configurar.webp',
  './backgrounds/bg-tabuleiro.jpg',
  './bg-tabuleiro.jpg',
  './backgrounds/bg-tabuleiro.jpeg',
  './bg-tabuleiro.jpeg',
  './backgrounds/bg-tabuleiro.png',
  './bg-tabuleiro.png',
  './backgrounds/bg-tabuleiro.webp',
  './bg-tabuleiro.webp',
  './backgrounds/bg-metodologia.jpg',
  './bg-metodologia.jpg',
  './backgrounds/bg-metodologia.jpeg',
  './bg-metodologia.jpeg',
  './backgrounds/bg-metodologia.png',
  './bg-metodologia.png',
  './backgrounds/bg-metodologia.webp',
  './bg-metodologia.webp',
  './backgrounds/bg-perfis.jpg',
  './bg-perfis.jpg',
  './backgrounds/bg-perfis.jpeg',
  './bg-perfis.jpeg',
  './backgrounds/bg-perfis.png',
  './bg-perfis.png',
  './backgrounds/bg-perfis.webp',
  './bg-perfis.webp',
  './backgrounds/bg-fluxos.jpg',
  './bg-fluxos.jpg',
  './backgrounds/bg-fluxos.jpeg',
  './bg-fluxos.jpeg',
  './backgrounds/bg-fluxos.png',
  './bg-fluxos.png',
  './backgrounds/bg-fluxos.webp',
  './bg-fluxos.webp',
  './backgrounds/bg-baralho.jpg',
  './bg-baralho.jpg',
  './backgrounds/bg-baralho.jpeg',
  './bg-baralho.jpeg',
  './backgrounds/bg-baralho.png',
  './bg-baralho.png',
  './backgrounds/bg-baralho.webp',
  './bg-baralho.webp',
  './backgrounds/bg-regras.jpg',
  './bg-regras.jpg',
  './backgrounds/bg-regras.jpeg',
  './bg-regras.jpeg',
  './backgrounds/bg-regras.png',
  './bg-regras.png',
  './backgrounds/bg-regras.webp',
  './bg-regras.webp',
  './backgrounds/bg-relatorio.jpg',
  './bg-relatorio.jpg',
  './backgrounds/bg-relatorio.jpeg',
  './bg-relatorio.jpeg',
  './backgrounds/bg-relatorio.png',
  './bg-relatorio.png',
  './backgrounds/bg-relatorio.webp',
  './bg-relatorio.webp',
  './backgrounds/bg-instalar.jpg',
  './bg-instalar.jpg',
  './backgrounds/bg-instalar.jpeg',
  './bg-instalar.jpeg',
  './backgrounds/bg-instalar.png',
  './bg-instalar.png',
  './backgrounds/bg-instalar.webp',
  './bg-instalar.webp',
  './backgrounds/bg-sobre.jpg',
  './bg-sobre.jpg',
  './backgrounds/bg-sobre.jpeg',
  './bg-sobre.jpeg',
  './backgrounds/bg-sobre.png',
  './bg-sobre.png',
  './backgrounds/bg-sobre.webp',
  './bg-sobre.webp',
  './bg-biblioteca.jpg',
  './bg-biblioteca.jpeg',
  './bg-biblioteca.png',
  './bg-biblioteca.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(async (cache) => {
        await cache.addAll(APP_SHELL);
        await Promise.all(
          OPTIONAL_BG_ASSETS.map((asset) =>
            fetch(asset)
              .then((res) => (res && res.ok ? cache.put(asset, res.clone()) : undefined))
              .catch(() => undefined)
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  // Áudios com Range (206 Partial Content) seguem direto pela rede para evitar erro no Cache API
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Nunca interceptar módulos do servidor de desenvolvimento Vite (npm run dev)
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // Configuração Pix: network-first com fallback offline para refletir alterações imediatamente
  if (url.pathname.endsWith('/pix-config.js')) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy))
            );
          }
          return response;
        })
        .catch(() =>
          caches.match(request, { ignoreSearch: true }).then(
            (cached) => cached || new Response('', { status: 503, statusText: 'Offline' })
          )
        )
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copyIndex = response.clone();
            const copyRoot = response.clone();
            event.waitUntil(
              caches.open(CACHE_VERSION).then((cache) =>
                Promise.all([
                  cache.put('./index.html', copyIndex),
                  cache.put('./', copyRoot),
                ])
              )
            );
          }
          return response;
        })
        .catch(() =>
          caches.match('./index.html').then((res) => res || caches.match('./'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) {
        event.waitUntil(
          fetch(request)
            .then((response) => {
              if (response && response.status === 200 && response.type === 'basic') {
                return caches
                  .open(CACHE_VERSION)
                  .then((cache) => cache.put(request, response.clone()));
              }
              return undefined;
            })
            .catch(() => undefined)
        );
        return cached;
      }

      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy))
            );
          }
          return response;
        })
        .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
