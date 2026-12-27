import { isIP } from 'node:net';
import { Redis } from '@upstash/redis';

let redis: Redis | null = null;
let warnedNoConfig = false;

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    if (!warnedNoConfig) {
      console.warn('rate-limit: Upstash env vars missing — rate limiting is DISABLED');
      warnedNoConfig = true;
    }
    return null;
  }
  redis ??= new Redis({ url, token });
  return redis;
}

type HeaderReader = { get(name: string): string | null };

/**
 * Client IP for rate limiting. www.odaidh.dev is proxied through Cloudflare
 * in front of Netlify, so cf-connecting-ip carries the real visitor IP;
 * x-nf-client-connection-ip would only see Cloudflare's edge (shared bucket).
 * x-forwarded-for is a fallback for local dev / other hosts. The global
 * daily cap is the spoof-proof backstop either way.
 */
export function getClientIp(headers: HeaderReader): string {
  return limitKey(
    headers.get('cf-connecting-ip') ??
    headers.get('x-nf-client-connection-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}

/**
 * One home or phone gets a whole IPv6 /64 (2^64 addresses), so counting single IPv6 addresses
 * would give every visitor endless fresh quotas. IPv6 counts per /64 instead, IPv4 per address.
 * Anything that isn't an address shares one 'unknown' bucket.
 */
function limitKey(ip: string): string {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
  if (mapped && isIP(mapped)) return mapped;

  const version = isIP(ip);
  if (version === 0) return 'unknown';
  if (version === 4) return ip;

  const [head, tail] = ip.split('%')[0].split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    const end = tail ? tail.split(':') : [];
    // an embedded IPv4 address (::1.2.3.4) takes the place of two groups
    const endLength = end.length + (tail.includes('.') ? 1 : 0);
    groups.push(...Array<string>(8 - groups.length - endLength).fill('0'), ...end);
  }
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':')}::/64`;
}

/**
 * Increment a per-day counter and return the new count.
 * Fails open (returns 0) if Redis is unconfigured or unreachable, so an
 * outage disables limiting rather than the feature itself.
 */
export async function incrementDailyCount(scope: string, id: string): Promise<number> {
  const client = getRedis();
  if (!client) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const key = `${scope}:${id}:${today}`;
  try {
    const count = await client.incr(key);
    if (count === 1) await client.expire(key, 86400);
    return count;
  } catch (err) {
    console.warn('rate-limit: Redis unavailable, failing open (no limits enforced)', err);
    return 0;
  }
}

/** For the health check: true if Redis answers, false if it is missing or unreachable. */
export async function pingRedis(): Promise<boolean> {
  const client = getRedis();
  if (!client) return false;
  try {
    return (await client.ping()) === 'PONG';
  } catch {
    return false;
  }
}
