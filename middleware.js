// Password gate for the Apple internship page (Vercel Routing Middleware, no build step).
// The password lives only in the Vercel project's environment variable APPLE_PASSWORD.
// Visitors who enter it get a cookie that unlocks /apple and its media for 30 days.
// Change the password in Vercel (Settings → Environment Variables) and redeploy: old cookies stop working.

export const config = {
  matcher: ['/apple', '/apple.html', '/assets/projects/apple/:path*'],
};

const COOKIE = 'apple_access';

async function token(password) {
  const data = new TextEncoder().encode(`choijenna.work/apple:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function lockPage(message = '') {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>Apple Internship — Jenna Choi</title>
  <link href="https://fonts.googleapis.com/css2?family=Fustat:wght@400;500;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles.css" />
  <style>
    .lock { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .lock__box { width: min(320px, 100%); display: flex; flex-direction: column; gap: 14px; }
    .lock__box h1 { font-family: var(--display); font-weight: 500; font-size: 22px; letter-spacing: -0.01em; }
    .lock__box p { color: var(--muted); line-height: 1.5; }
    .lock__row { display: flex; gap: 8px; }
    .lock__row input { flex: 1; min-width: 0; height: 36px; padding: 0 14px; border: 1px solid var(--rule); border-radius: 999px; background: #fff; font: inherit; color: var(--ink); }
    .lock__row input:focus { outline: none; border-color: var(--ink); }
    .lock__row button { height: 36px; padding: 0 16px; border: 0; border-radius: 999px; background: var(--ink); color: #fff; font: inherit; cursor: pointer; }
    .lock__err { color: #c0392b !important; }
  </style>
</head>
<body>
  <main class="lock">
    <form class="lock__box" method="post" action="/apple">
      <a class="back" href="/">← Back home</a>
      <h1>Apple Internship</h1>
      <p>This project is password protected. Enter the password to view it, or get in touch and let’s connect.</p>
      <div class="lock__row">
        <input type="password" name="password" aria-label="Password" placeholder="Password" autocomplete="current-password" required autofocus />
        <button type="submit">View</button>
      </div>
      ${message ? `<p class="lock__err">${message}</p>` : ''}
    </form>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

export default async function middleware(request) {
  // Until APPLE_PASSWORD is set, the normal prompt shows and no password works.
  const password = process.env.APPLE_PASSWORD || null;
  const expected = password ? await token(password) : null;
  const url = new URL(request.url);

  if (request.method === 'POST' && (url.pathname === '/apple' || url.pathname === '/apple.html')) {
    const form = await request.formData();
    if (!password || form.get('password') !== password) return lockPage('That password isn’t right. Try again.');
    return new Response(null, {
      status: 303,
      headers: {
        location: '/apple',
        'set-cookie': `${COOKIE}=${expected}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  // Unlocked: continue to the page or file as usual (same as next() from @vercel/functions)
  if (expected && readCookie(request, COOKIE) === expected) return new Response(null, { headers: { 'x-middleware-next': '1' } });

  if (url.pathname.startsWith('/assets/')) return new Response('Password required', { status: 401 });
  return lockPage();
}
