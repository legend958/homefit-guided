// Workout PWA service worker - versioned offline-first cache.
const CACHE_NAME = "workout-cache-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./workout_complete_vector_library_93/master_exercises.json",
  "./workouts.json", // optional future exercise data network-first
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

// All local animated SVG/GIF exercise art (regenerate with npm run generate:media).
const MEDIA_SLUGS = "ankle-stiffness-bounce,arm-circles,basketball-athletic-stance,basketball-lateral-lunge,basketball-squat-calf-raise,bird-dog,bodyweight-squat,boxing-footwork-step,boxing-stance-guard,brake-reaccelerate-cut,calf-raise,cat-cow,chair-squat,child-pose,closeout-footwork,cobra-stretch,crunches,dead-bug,deceleration-stick,defensive-slide,drop-step-turn,first-step-drive,forearm-plank,forward-lunge,glute-bridge,hamstring-stretch,heel-taps,high-knees,high-knees-march,hip-flexor-stretch,hip-hinge,hook-uppercut-shadow,jab-cross-elbow-shadow,jab-cross-shadow,jump-stop-balance,jumping-jacks-low-impact,knee-guard-shadow,knee-pushup,lateral-first-step-push,lateral-lunge,lying-knee-tucks,march-in-place,mountain-climbers,muay-thai-footwork,muay-thai-shadow-flow,muay-thai-stance,pivot-jab-step,placeholder,plank,push-up,quad-stretch,reverse-lunge,russian-twist,shadow-boxing-flow,shoulder-rolls,side-bends,single-leg-balance-reach,sit-to-stand,slip-roll-shadow,split-squat-drive,staggered-start-steps,standing-calf-raise,standing-knee-taps,standing-punches,standing-side-bends,standing-stretch,step-jacks,step-touches,sumo-squat,superman,teep-balance,torso-twist,wall-pushup,wall-sit".split(",");
const PRECACHE = [
  ...APP_SHELL,
  ...MEDIA_SLUGS.flatMap((slug) => [`./media/exercises/${slug}.svg`, `./media/exercises/${slug}.gif`]),
];

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function networkFirst(request, shellFallback) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      if (shellFallback) await cache.put(shellFallback, response.clone());
    }
    return response;
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true, ignoreVary: true })) ||
      (shellFallback ? await cache.match(shellFallback, { ignoreVary: true }) : null) ||
      new Response("", { status: 504, statusText: "Offline" })
    );
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        PRECACHE.map(async (url) => {
          try {
            const response = await fetch(new Request(url, { cache: "reload" }));
            if (response.ok) await cache.put(url, response.clone());
          } catch {
            // Optional asset (e.g. workouts.json) may not exist yet.
          }
        }),
      );
      // Precache hashed production bundles referenced by index.html, plus route chunks.
      const html = await (await cache.match("./index.html", { ignoreVary: true }))?.text();
      if (html) {
        const refs = [...html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)].map((m) => m[1]);
        const chunks = new Set(refs.map((ref) => new URL(ref, self.registration.scope).href));
        await Promise.allSettled(
          [...chunks].map(async (href) => {
            try {
              const response = await fetch(new Request(href, { cache: "reload" }));
              if (!response.ok) return;
              await cache.put(href, response.clone());
              if (href.endsWith(".js")) {
                const text = await response.text();
                for (const match of text.matchAll(/["'](assets\/[A-Za-z0-9_.-]+\.js)["']/g)) {
                  chunks.add(new URL("./" + match[1], self.registration.scope).href);
                }
              }
            } catch {
              // Runtime cache-first will pick it up on next load.
            }
          }),
        );
        await Promise.allSettled(
          [...chunks].map(async (href) => {
            if (await cache.match(href, { ignoreVary: true })) return;
            try {
              const response = await fetch(new Request(href, { cache: "reload" }));
              if (response.ok) await cache.put(href, response.clone());
            } catch {
              // ignore
            }
          }),
        );
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith("workout-cache-") && key !== CACHE_NAME).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Never intercept Groq API or Google Fonts.

  if (url.pathname.endsWith("/workouts.json")) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "./index.html"));
    return;
  }

  // Leave Vite dev-server modules/HMR to the network.
  if (/^\/(@|src\/|node_modules\/)/.test(url.pathname)) return;

  // Lazily cache visited ./vector_gifs/*.gif (and other local assets) without slowing initial load.
  if (/\/vector_gifs\/[^/]+\.gif$/i.test(url.pathname) || /\.(?:css|js|json|svg|png|gif|jpg|jpeg|webp|ico|woff2?)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
