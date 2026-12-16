import { clientsClaim, setCacheNameDetails, skipWaiting } from 'workbox-core';
import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

setCacheNameDetails({ prefix: 'conference-app' });
/**
 * The precacheAndRoute() method efficiently caches and responds to
 * requests for URLs in the manifest.
 * See https://goo.gl/S9QRab
 */

precacheAndRoute(self.__WB_MANIFEST || [], {});

skipWaiting();
clientsClaim();

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      cacheNames.forEach((c) => caches.delete(c));
    }),
  );
});

let imagesToCache = [];
let dataToCache = [];

self.addEventListener('message', async (event) => {
  if (event.data.command === 'speakerImagesUpdate') {
    imagesToCache = event.data.uris;
    const cache = await caches.open('speaker-images');
    cache.addAll(imagesToCache);
  }

  if (event.data.command === 'conferenceDataUpdate') {
    dataToCache = event.data.uris;
    const cache = await caches.open('conference-data');
    cache.addAll(dataToCache);
  }
});

function imageUrlMatcher(uris, context) {
  const href = context.url.href;
  const index = uris.indexOf(href);
  if (index < 0)
  {
    return null;
  }
  return true;
}

function dataUrlMatcher(uris, context) {
  const href = context.url.href;
  for (const uri of uris) {
      if (uri.startsWith("http:") || uri.startsWith('https:')) {
        if (href === uri) {
          return true;
        }
      } else {
        if (context.url.pathname === uri) {
          return true;          
        }
      }
  }
  return null;
}

registerRoute(
  function (context) { return imageUrlMatcher(imagesToCache, context)},
  new CacheFirst({
    cacheName: 'speaker-images',
    plugins: [
      new ExpirationPlugin({
        maxAgeSeconds: 60 * 60 * 24, // 24 Hours
      }),
    ],
  }),
);

registerRoute(
  function (context) { return dataUrlMatcher(dataToCache, context)},
  new StaleWhileRevalidate({
    cacheName: 'conference-data',
    plugins: [
      new ExpirationPlugin({
        maxAgeSeconds: 60 * 30, // 30 Minuten
      }),
    ],
  }),
);
