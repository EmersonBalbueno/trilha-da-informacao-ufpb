const CACHE_SHELL = "caderno-estudo-shell-v23";
const CACHE_DATA = "caderno-estudo-data-v23";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/css/tokens.css",
  "./assets/css/app.css",
  "./assets/js/storage.js",
  "./assets/js/text-prep.js",
  "./assets/js/study-engine.js",
  "./assets/js/crossword-engine.js",
  "./assets/js/cloze-engine.js",
  "./assets/js/exam-engine.js",
  "./assets/js/pdf-export.js",
  "./assets/js/pdf-module.js",
  "./assets/js/pix-config.js",
  "./assets/js/autor-config.js",
  "./assets/js/a11y-tts.js",
  "./assets/js/workspace.js",
  "./assets/js/app.js",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/img/ranhuras-metalicas.svg",
  "./assets/img/ranhuras-metalicas-dark.svg",
  "./assets/img/cantoneira-futurista.svg",
  "./assets/img/estante-futurista.svg",
  "./assets/img/tira-facil.svg",
  "./assets/img/tira-media.svg",
  "./assets/img/tira-dificil.svg",
  "./assets/img/tira-branca.svg",
  "./estudos/index.json",
  "./estudos/cruzadas.json",
  "./estudos/lacunas-exemplos.json",
  "./estudos/exemplo-modelo.json",
  "./estudos/baralho-cartas-brancas-biblio-memoria.json",
  "./estudos/baralho-hlrc-u1-antiguidade.json",
  "./estudos/baralho-hlrc-u2-media-imprensa.json",
  "./estudos/baralho-hlrc-u3-modernidade-digital.json",
  "./estudos/apontamentos-hlrc.json",
  "./prompts/PROMPT-MESTRE-CHAT-PDF.md",
  "./prompts/PROMPT-MESTRE-NOTEBOOKLM.md",
  "./prompts/GUIA-CONFERENCIA-VIDE-VERSO.md"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_SHELL).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const allowed = new Set([CACHE_SHELL, CACHE_DATA]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !allowed.has(key))
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Configuração Pix: network-first com revalidação para refletir alterações sem trocar versão do cache
  if (url.pathname.endsWith("/pix-config.js") || url.pathname.endsWith("/autor-config.js")) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_SHELL).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) => cached || new Response("", { status: 503, statusText: "Offline" })
          )
        )
    );
    return;
  }

  // Baralhos e arquivos de estudo: stale-while-revalidate com fallback seguro offline
  if (url.pathname.includes("/estudos/") && url.pathname.endsWith(".json")) {
    event.respondWith(
      caches.open(CACHE_DATA).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return (
          fresh ||
          (await caches.match(request)) ||
          new Response("{}", {
            status: 503,
            statusText: "Offline",
            headers: { "Content-Type": "application/json; charset=utf-8" }
          })
        );
      })
    );
    return;
  }

  // Demais ativos: cache-first com fallback controlado quando offline
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_SHELL).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === "navigate") {
            return caches.match("./index.html").then(
              (fallback) => fallback || new Response("Offline", { status: 503, statusText: "Offline" })
            );
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
