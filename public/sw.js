const CACHE_NAME = 'testmydevice-shell-v3'

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    try {
      const response = await fetch('/', { cache: 'reload' })
      if (response.ok) {
        const html = await response.clone().text()
        await cache.put('/', response)
        const entryAssets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
          .map((match) => match[1])
          .filter((path) => path && path.startsWith('/assets/'))
        const visited = new Set()
        const visiting = new Set()

        const precacheAsset = async (path) => {
          let url
          try {
            url = new URL(path, self.location.origin)
          } catch {
            return
          }
          if (url.origin !== self.location.origin || !url.pathname.startsWith('/assets/')) return
          if (!/\.(?:m?js|css|woff2?|ttf|otf|svg|png|jpe?g|webp|avif)$/i.test(url.pathname)) return
          if (visited.has(url.href) || visiting.has(url.href)) return
          visiting.add(url.href)

          try {
            const asset = await fetch(url.href, { cache: 'reload' })
            if (!asset.ok) return
            await cache.put(url.href, asset.clone())
            visited.add(url.href)

            const contentType = asset.headers.get('content-type') || ''
            const dependencies = []
            if (contentType.includes('text/css')) {
              const css = await asset.text()
              for (const match of css.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g)) {
                dependencies.push(match[1])
              }
            } else if (contentType.includes('javascript') || contentType.includes('ecmascript')) {
              const script = await asset.text()
              for (const match of script.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)(["'`])([^"'`]+)\1/g)) {
                dependencies.push(new URL(match[2], url).href)
              }
            }
            await Promise.all(dependencies.map(precacheAsset))
          } catch {
            // Keep the shell usable even if an optional asset could not be cached.
          } finally {
            visiting.delete(url.href)
          }
        }

        await Promise.all(entryAssets.map(precacheAsset))
        await Promise.all(['/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'].map(async (path) => {
          try {
            const response = await fetch(path, { cache: 'reload' })
            if (response.ok) await cache.put(path, response)
          } catch {
            // App metadata is optional for the cached test shell.
          }
        }))
      }
    } catch {
      // A failed pre-cache must not prevent a later online install.
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith('testmydevice-') && key !== CACHE_NAME).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'GET_OFFLINE_STATUS' || !event.ports?.[0]) return
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    const shellCached = Boolean(await cache.match('/'))
    event.ports[0].postMessage({ type: 'OFFLINE_STATUS', shellCached })
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        const cache = await caches.open(CACHE_NAME)
        if (response.ok) await cache.put('/', response.clone())
        return response
      } catch {
        const cached = await caches.match('/', { ignoreVary: true })
        return cached || Response.error()
      }
    })())
    return
  }

  if (!url.pathname.startsWith('/assets/')) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME)
    const cached = await cache.match(request, { ignoreVary: true })
    if (cached) return cached
    try {
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    } catch {
      return Response.error()
    }
  })())
})
