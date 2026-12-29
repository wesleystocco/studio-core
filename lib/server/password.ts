import 'server-only';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const run = (pass: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pass.normalize('NFKC'), salt, 32, { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 }, (e, k) => (e ? no(e) : ok(k))));
export const hash = async (pass: string) => { const salt = randomBytes(16); return `${salt.toString('base64')}.${(await run(pass, salt)).toString('base64')}`; };
export const matches = async (pass: string, saved: string) => { const [salt, key] = saved.split('.').map(x => Buffer.from(x, 'base64')); return timingSafeEqual(key, await run(pass, salt)); };
