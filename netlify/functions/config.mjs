import { json } from './lib.mjs';

export default async () => json(200, {
  gcashNumber: process.env.GCASH_NUMBER || '',
  gcashName: process.env.GCASH_ACCOUNT_NAME || ''
});
