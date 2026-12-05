import { json, newToken, parseBody, safeEqual, sessionHash, sessionStore } from './lib.mjs';

export default async request => {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || process.env.ADMIN_PASSWORD.startsWith('replace-with-')) {
    return json(503, { error: 'Owner access has not been configured.' });
  }
  const input = await parseBody(request);
  if (!input || !safeEqual(String(input.email || '').trim().toLowerCase(), String(process.env.ADMIN_EMAIL).trim().toLowerCase()) || !safeEqual(input.password || '', process.env.ADMIN_PASSWORD)) {
    return json(401, { error: 'Incorrect password.' });
  }
  const token = newToken();
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  await sessionStore().setJSON(sessionHash(token), { expiresAt });
  return json(200, { ok: true }, {
    'Set-Cookie': `bossb_admin=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/.netlify/functions; Max-Age=28800`
  });
};
