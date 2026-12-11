import { adminResponse } from './admin-auth.mjs';

const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; script-src 'self' 'unsafe-inline' https://ajax.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://www.googletagmanager.com https://clarity.ms https://*.clarity.ms; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://api.qrserver.com https://google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://clarity.ms https://*.clarity.ms; media-src 'self' blob:; connect-src 'self' blob: https://ajax.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://clarity.ms https://*.clarity.ms; worker-src 'self' blob:",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function withSecurityHeaders(response, extra = {}) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries({ ...securityHeaders, ...extra })) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function serveMobileHero(request, assets) {
  const fullRequest = new Request(request);
  fullRequest.headers.delete('Range');
  const response = await assets.fetch(fullRequest);
  if (response.status !== 200) return response;

  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
  const ifRange = request.headers.get('If-Range');
  if (request.method !== 'GET' || !range || (!range[1] && !range[2]) ||
      (ifRange && ifRange !== headers.get('ETag') && ifRange !== headers.get('Last-Modified'))) {
    return new Response(response.body, { headers });
  }

  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

const portfolioReels = new Set([
  '/assets/projects/anything-speaker-product-animation/speaker-commercial-master-web.mp4',
  '/assets/projects/monster-energy-can-visualization/unleash-the-monster-new-web.mp4',
]);

async function servePortfolioReel(request, assets) {
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
  const original = await assets.fetch(request);
  if (original.status !== 200) return original;
  const headers = new Headers(original.headers);
  headers.set('Accept-Ranges', 'bytes');
  const ifRange = request.headers.get('If-Range');
  const full = () => new Response(original.body, { headers });
  if (request.method !== 'GET' || !range || (!range[1] && !range[2]) || !original.body ||
      (ifRange && ifRange !== headers.get('ETag') && ifRange !== headers.get('Last-Modified'))) {
    return full();
  }
  const sizeText = headers.get('Content-Length');
  const size = Number(sizeText);
  if (!sizeText || !Number.isSafeInteger(size) || size <= 0) {
    await original.body.cancel();
    return serveMobileHero(request, assets);
  }

  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    await original.body.cancel();
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }
  const reader = original.body.getReader();
  let offset = 0;
  const body = new ReadableStream({
    async pull(controller) {
      while (offset <= end) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunkStart = offset;
        offset += value.byteLength;
        if (offset <= start) continue;
        controller.enqueue(value.subarray(Math.max(0, start - chunkStart), end + 1 - chunkStart));
        if (offset <= end) return;
      }
      controller.close();
      await reader.cancel();
    },
    cancel(reason) { return reader.cancel(reason); },
  });
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  if (typeof FixedLengthStream === 'function') {
    const fixed = new FixedLengthStream(end - start + 1);
    void body.pipeTo(fixed.writable).catch(() => {});
    return new Response(fixed.readable, { status: 206, headers });
  }
  return new Response(body, { status: 206, headers });
}

export default {
  async fetch(request, env) {
    const responseHeaders = env.SITE_NOINDEX === 'true' ? { 'X-Robots-Tag': 'noindex' } : {};
    const secure = response => withSecurityHeaders(response, responseHeaders);
    const url = new URL(request.url);
    let path;
    try {
      path = decodeURIComponent(url.pathname).replace(/\\/g, '/');
    } catch {
      return secure(new Response('Bad request', { status: 400 }));
    }
    const normalized = new URL(path, url.origin).pathname.replace(/\/+$/, '');
    if (normalized === '/contact' || normalized === '/contact.html') {
      responseHeaders['Content-Security-Policy'] = securityHeaders['Content-Security-Policy']
        .replace("form-action 'self';", "form-action 'self' https://formsubmit.co;");
    }

    if (/(^|\/)admin(?:\.html)?\/*$/i.test(path) || /(^|\/)admin(?:\.html)?$/i.test(normalized)) {
      return secure(await adminResponse(request, env));
    }
    if (path === '/assets/video/speaker-hero-mobile-portrait.mp4' ||
        path === '/assets/video/speaker-hero-mobile.mp4' || path === '/assets/video/speaker-hero-portrait.mp4' || path === '/assets/video/speaker-hero-full-mobile.mp4' || path === '/assets/video/anything-speaker-hero-web.mp4') {
      return secure(await serveMobileHero(request, env.ASSETS));
    }
    if (portfolioReels.has(path)) return secure(await servePortfolioReel(request, env.ASSETS));
    let assetRequest = request;
    if (path === '/projects/dior-sauvage-luxury-fragrance/' || path === '/projects/dior-sauvage-luxury-fragrance') {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = '/case-studies/dior-sauvage/';
      assetRequest = new Request(assetUrl, request);
    }
    let asset = await env.ASSETS.fetch(assetRequest);
    if (env.SITE_NOINDEX === 'true' && asset.status === 200 &&
        asset.headers.get('Content-Type')?.startsWith('text/html')) {
      asset = new HTMLRewriter().on('head', {
        element(head) {
          head.append('<meta name="robots" content="noindex">', { html: true });
        },
      }).transform(asset);
    }
    if (env.SITE_NOINDEX === 'true' && path === '/' && request.method === 'GET' &&
        url.searchParams.get('refresh-cache') === '2026-11-26' && asset.status === 200 &&
        asset.headers.get('Content-Type')?.startsWith('text/html')) {
      return withSecurityHeaders(asset, {
        ...responseHeaders,
        'Clear-Site-Data': '"cache"',
        'Cache-Control': 'no-store',
      });
    }
    return secure(asset);
  },
};


