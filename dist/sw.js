const CACHE_NAME = 'glider-cache-v39';

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./icon.png",
  "./js/core.js",
  "./js/game.js",
  "./js/multiplayer.js",
  "./js/staff-ghosts.js",
  "./js/tutorial.js",
  "./js/ui.js",
  "https://cdn.jsdelivr.net/npm/three@0.152.0/build/three.min.js",
  "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"
];

const EXTRA_ASSETS = [
  "./assets/img/16-bit_chaser_back.gif",
  "./assets/img/16_bit_chaser_down.png",
  "./assets/img/16_bite_glider_left.png",
  "./assets/img/16_bite_glider_right.png",
  "./assets/img/16_bite_glider_top.png",
  "./assets/img/1stplace.png",
  "./assets/img/2dsprites.png",
  "./assets/img/2ndplace.png",
  "./assets/img/2ndplacefinish.png",
  "./assets/img/3rdplace.png",
  "./assets/img/3rdplacefinish.png",
  "./assets/img/4thplace.png",
  "./assets/img/4thplacefinish.png",
  "./assets/img/5thplace.png",
  "./assets/img/5thplacefinish.png",
  "./assets/img/Animatedexclamtion.gif",
  "./assets/img/D-pad.png",
  "./assets/img/Dpadup.png",
  "./assets/img/FlappyGlider.png",
  "./assets/img/Grandprixtrophy.png",
  "./assets/img/Keycurser.png",
  "./assets/img/LeadQA.png",
  "./assets/img/MeatyCrismson.png",
  "./assets/img/RGBglider64PFP.png",
  "./assets/img/TriStar.png",
  "./assets/img/Tvturnedoff.gif",
  "./assets/img/aethercup.png",
  "./assets/img/akane.png",
  "./assets/img/akanePFP.png",
  "./assets/img/aphelionapex.png",
  "./assets/img/aphelionapexlogo.png",
  "./assets/img/aphelionapexname.png",
  "./assets/img/aphelioncup.png",
  "./assets/img/aphelionlogo.png",
  "./assets/img/aphleionsaveencoder.png",
  "./assets/img/artand16bitvis.png",
  "./assets/img/artistpfp1.png",
  "./assets/img/artistpfp2.png",
  "./assets/img/bigblueheart.png",
  "./assets/img/bigcobweb.png",
  "./assets/img/blockBanner.png",
  "./assets/img/bluering.png",
  "./assets/img/boatPFP.png",
  "./assets/img/bottomhud.png",
  "./assets/img/breakbutton.png",
  "./assets/img/brickwallforflappyglider.png",
  "./assets/img/brokenTV.png",
  "./assets/img/canyon.png",
  "./assets/img/challenges.png",
  "./assets/img/chimneytop.png",
  "./assets/img/chimneytopclosed.png",
  "./assets/img/cliffs.png",
  "./assets/img/completefinish.png",
  "./assets/img/cornercobweb.png",
  "./assets/img/defaultOST.png",
  "./assets/img/deterious mind.png",
  "./assets/img/devtoolsonly.png",
  "./assets/img/doge_notdetectedname.png",
  "./assets/img/dpaddown.png",
  "./assets/img/dpaddownleft.png",
  "./assets/img/dpaddownright.png",
  "./assets/img/dpadleft.png",
  "./assets/img/dpadright.png",
  "./assets/img/dpadupleft.png",
  "./assets/img/dpadupright.png",
  "./assets/img/embercup.png",
  "./assets/img/emptypfp.png",
  "./assets/img/filter.png",
  "./assets/img/finish.png",
  "./assets/img/finishbanner.png",
  "./assets/img/fishbanner.png",
  "./assets/img/flightcontrols.png",
  "./assets/img/flightharnesanimation.png",
  "./assets/img/flyoff.png",
  "./assets/img/foxbutbettername.png",
  "./assets/img/fullsheet.png",
  "./assets/img/galecup.png",
  "./assets/img/gamedirector.png",
  "./assets/img/glacial.png",
  "./assets/img/glider64disc2.png",
  "./assets/img/gliderPFPrga.png",
  "./assets/img/gliderbirdbackground.png",
  "./assets/img/glidercanopyanddrone.png",
  "./assets/img/glidercurser.png",
  "./assets/img/glidercurser_select.png",
  "./assets/img/gliderdefaultbanner.png",
  "./assets/img/gliderfonthting2.png",
  "./assets/img/gliderfontthing.png",
  "./assets/img/gliderinair.png",
  "./assets/img/glitched_1.gif",
  "./assets/img/grandprix.png",
  "./assets/img/gratestgliderunlockimage.png",
  "./assets/img/grayring.png",
  "./assets/img/halloweenbar.png",
  "./assets/img/halloweenfence.png",
  "./assets/img/halloweenfence2.png",
  "./assets/img/halloweenminimap.png",
  "./assets/img/islands.png",
  "./assets/img/jukebox.png",
  "./assets/img/juniorplay.png",
  "./assets/img/konekofirename.gif",
  "./assets/img/konekofirename2.png",
  "./assets/img/krakenPFP.png",
  "./assets/img/leadprogramming.png",
  "./assets/img/lessthan1stbanner.png",
  "./assets/img/love.gif",
  "./assets/img/maneatingburg.gif",
  "./assets/img/mobilePortPFP.png",
  "./assets/img/moon.png",
  "./assets/img/moonbanner.png",
  "./assets/img/musicdisc64.png",
  "./assets/img/musicdiscdefault.png",
  "./assets/img/nopfpequiped.png",
  "./assets/img/odysseycup.png",
  "./assets/img/oranggliderpfp.png",
  "./assets/img/phyicsandaero.png",
  "./assets/img/pigbanner.png",
  "./assets/img/pixil-gif-drawing_7.gif",
  "./assets/img/present.png",
  "./assets/img/pumpkin.png",
  "./assets/img/randomshuffle.png",
  "./assets/img/rip_n00bname.png",
  "./assets/img/rudderRight.png",
  "./assets/img/rudderleft.png",
  "./assets/img/rudderleftclick.png",
  "./assets/img/rudderrightclick.png",
  "./assets/img/seniorflightsaftey.png",
  "./assets/img/shop.png",
  "./assets/img/singletrack.png",
  "./assets/img/skulltv.png",
  "./assets/img/specialthankseveryone.png",
  "./assets/img/speed.png",
  "./assets/img/speedemeterpointer2.png",
  "./assets/img/stuntsbutton.png",
  "./assets/img/sunrisecup.png",
  "./assets/img/susguyPFP.png",
  "./assets/img/suspiciousfella.gif",
  "./assets/img/suspiciousfellaloop.gif",
  "./assets/img/thatsallfools.png",
  "./assets/img/theapp_herename.png",
  "./assets/img/theme2minimap.png",
  "./assets/img/topleftstats.png",
  "./assets/img/uiuxdesgin.png",
  "./assets/img/unlockedmessage.png",
  "./assets/img/upcomingevent.gif",
  "./assets/img/victoriusBanner.png",
  "./assets/img/victoriusPFP.png",
  "./assets/img/volcanomap.png",
  "./assets/img/wavesPFP.png",
  "./assets/img/what_a_concept.gif",
  "./assets/img/woahlastnamecrazy.gif",
  "./assets/audio/5ththeme.mp3",
  "./assets/audio/Glider_Menu_Theme_v2.wav",
  "./assets/audio/creditsgliderscreen.mp3",
  "./assets/audio/elevatorshopmusic.wav",
  "./assets/audio/escmusicglider2.mp3",
  "./assets/audio/fifth.mp3",
  "./assets/audio/first.mp3",
  "./assets/audio/firstto4ththeme.mp3",
  "./assets/audio/fourth.mp3",
  "./assets/audio/glidermenutheme2.wav",
  "./assets/audio/impossible_mode_unlock.mp3",
  "./assets/audio/interact 2.mp3",
  "./assets/audio/interact 3.mp3",
  "./assets/audio/interact 4.mp3",
  "./assets/audio/interact1.mp3",
  "./assets/audio/intro64.mp3",
  "./assets/audio/jingle64-2.mp3",
  "./assets/audio/jingle64-3.mp3",
  "./assets/audio/jingle64-4.mp3",
  "./assets/audio/jingle64-5.mp3",
  "./assets/audio/jingle64-6.mp3",
  "./assets/audio/jingle64-8.mp3",
  "./assets/audio/jingle64.mp3",
  "./assets/audio/okayithinkthisisdone.mp3",
  "./assets/audio/purchase_jingle.mp3",
  "./assets/audio/purchase_jingle2.mp3",
  "./assets/audio/purchase_jingle3.mp3",
  "./assets/audio/second.mp3",
  "./assets/audio/shopmenumusic2.mp3",
  "./assets/audio/startup.mp3",
  "./assets/audio/third.mp3",
  "./ghosts/Doge_notedetectedStaffGhost.json",
  "./ghosts/ExpertGhost.json",
  "./ghosts/Rip_n00bStaffGhost.json"
];

async function precachePool(cache, urls, concurrency = 16) {
  const existingKeys = await cache.keys();
  const existingUrls = new Set(existingKeys.map((req) => req.url));
  const queue = urls.filter((url) => {
    try {
      const absUrl = new URL(url, self.location.href).href;
      return !existingUrls.has(absUrl);
    } catch (e) {
      return true;
    }
  });

  let index = 0;
  const workerCount = Math.min(concurrency, queue.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (index < queue.length) {
      const url = queue[index++];
      try {
        await cache.add(url);
      } catch (err) {}
    }
  });
  await Promise.all(workers);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await precachePool(cache, CORE_ASSETS, 16);
    await precachePool(cache, EXTRA_ASSETS, 16);
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => k !== CACHE_NAME ? caches.delete(k) : null));
    await self.clients.claim();
  })());
});

async function handleRangeRequest(request, cachedResponse) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return cachedResponse;

  const arrayBuffer = await cachedResponse.arrayBuffer();
  const bytes = rangeHeader.replace(/bytes=/, '').split('-');
  const start = parseInt(bytes[0], 10);
  const end = bytes[1] ? parseInt(bytes[1], 10) : arrayBuffer.byteLength - 1;
  const slicedBuffer = arrayBuffer.slice(start, end + 1);

  return new Response(slicedBuffer, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      ...Object.fromEntries(cachedResponse.headers.entries()),
      'Content-Range': `bytes ${start}-${end}/${arrayBuffer.byteLength}`,
      'Content-Length': slicedBuffer.byteLength,
      'Accept-Ranges': 'bytes'
    }
  });
}

function fetchWithTimeout(request, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetchWithTimeout(e.request, 5000)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(async () => {
          return (await caches.match('./index.html')) || (await caches.match('./'));
        })
    );
    return;
  }

  if (url.origin === self.location.origin && /\.(js|css|html)$/.test(url.pathname)) {
    e.respondWith(
      fetchWithTimeout(e.request, 5000)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(e.request);
          if (exact) return exact;
          const loose = await caches.match(e.request, { ignoreSearch: true });
          if (loose) return loose;
          return new Response('', { status: 504, statusText: 'Offline' });
        })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(async (cachedResponse) => {
      if (cachedResponse) {
        if (e.request.headers.get('range')) {
          return handleRangeRequest(e.request, cachedResponse);
        }
        return cachedResponse;
      }
      return fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && (url.origin === self.location.origin || url.hostname.includes('cdn.jsdelivr.net') || url.hostname.includes('unpkg.com'))) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => new Response('', { status: 404, statusText: 'Not Found' }));
    })
  );
});
