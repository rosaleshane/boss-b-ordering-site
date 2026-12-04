import { cookieValue, json, sessionHash, sessionStore } from './lib.mjs';

export default async event => {
  let token = '';
  try { token = decodeURIComponent(cookieValue(event, 'bossb_admin')); } catch { /* Invalid cookies are simply cleared. */ }
  if (token) await sessionStore().delete(sessionHash(token)).catch(() => {});
  return json(200, { ok: true }, {
    'Set-Cookie': 'bossb_admin=; HttpOnly; Secure; SameSite=Strict; Path=/.netlify/functions; Max-Age=0'
  });
};
