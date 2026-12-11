const adminEmail = 'mustafagamal.3d@gmail.com';
const cookieName = '__Host-mj_admin';
const encoder = new TextEncoder();
const noStore = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function loginPage(status = 200, error = '') {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in | MJ Studio</title><link rel="stylesheet" href="/css/design-system.css?v=8.0">
<style>body{padding:1rem;margin:0;min-height:100vh;display:grid;place-items:center;background:#f4fafc;color:#0f172a;font:1rem system-ui}
main{box-sizing:border-box;width:min(100%,28rem);padding:2rem;border-radius:16px;background:white;box-shadow:0 10px 32px #0f172a15}
h1{margin:.5rem 0 1.5rem}label{display:block;font-weight:600;margin:.8rem 0 .35rem}input,button{width:100%;box-sizing:border-box;font:inherit;padding:.75rem;border-radius:8px;border:1px solid #94a3b8}
button{background:#111;color:white;margin-top:1.25rem;cursor:pointer}a{color:#17637a}p[role=alert]{color:#9f1239}</style>
<main><a href="/"><img src="/assets/images/brand-logo.png" width="48" height="36" alt="MJ Studio"></a>
<h1>Sign in to MJ Studio</h1>${error ? `<p role="alert">${error}</p>` : ''}
<form action="/admin.html" method="post"><label for="email">Email address</label>
<input id="email" name="email" type="email" autocomplete="username" required>
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button></form></main></html>`, { status, headers: noStore });
}

async function digest(value) {
  return crypto.subtle.digest('SHA-256', encoder.encode(value));
}

async function signature(token, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name:'HMAC', hash:'SHA-256' }, false, ['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(token))), b => b.toString(16).padStart(2,'0')).join('');
}

export async function adminResponse(request, env) {
  const secret = env.ADMIN_PASSWORD;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== new URL(request.url).origin) return loginPage(403, 'Open this page directly and try again.');
    if (typeof secret !== 'string' || secret.length < 24 || !env.CONTACT_RATE_LIMIT) return loginPage(503, 'Admin sign-in has not been configured.');
    const rate = await env.CONTACT_RATE_LIMIT.limit({ key: 'admin:' + (request.headers.get('CF-Connecting-IP') || 'unknown') });
    if (!rate.success) return loginPage(429, 'Too many attempts. Try again in a minute.');
    if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return loginPage(400, 'Invalid sign-in request.');
    const length = Number(request.headers.get('Content-Length'));
    if (!Number.isInteger(length) || length < 1 || length > 2048) return loginPage(400, 'Invalid sign-in request.');
    const form = new URLSearchParams(await request.text());
    const [actual, expected] = await Promise.all([digest(form.get('password') || ''), digest(secret)]);
    if (form.get('email')?.trim().toLowerCase() !== adminEmail || !crypto.subtle.timingSafeEqual(actual, expected)) {
      return loginPage(401, 'Email or password is incorrect.');
    }
    const expires = Math.floor(Date.now()/1000) + 3600;
    const token = `${expires}.${crypto.randomUUID()}`;
    const signed = token + '.' + await signature(token,secret);
    return new Response(null,{status:303,headers:{...noStore, Location:'/admin.html', 'Set-Cookie':`${cookieName}=${signed}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600`}});
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405,headers:noStore});
  const signed = (request.headers.get('Cookie') || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  if (typeof secret !== 'string' || secret.length < 24 || !signed || !/^\d{10}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(signed)) return loginPage();
  const [expires, id, mac] = signed.split('.');
  if (Number(expires) <= Date.now()/1000) return loginPage();
  const [actual, expected] = await Promise.all([digest(mac), digest(await signature(expires+'.'+id, secret))]);
  if (!crypto.subtle.timingSafeEqual(actual,expected)) return loginPage();
  const url=new URL('/admin',request.url);
  const response=await env.ASSETS.fetch(new Request(url,{method:request.method}));
  const headers=new Headers(response.headers);
  headers.set('Cache-Control','private, no-store');
  headers.set('X-Robots-Tag','noindex, nofollow');
  return new Response(response.body,{status:response.status,headers});
}
