import { BlockList, isIP } from 'node:net';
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

// Cloudflare's own addresses, from https://www.cloudflare.com/ips/ (copied 2026-12-27; they rarely
// change). If Cloudflare adds a range that is missing here, visitors arriving through it share
// one quota per Cloudflare server until it is added.
const CLOUDFLARE_RANGES = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

const cloudflare = new BlockList();
for (const range of CLOUDFLARE_RANGES) {
  const [network, prefix] = range.split('/');
  cloudflare.addSubnet(network, Number(prefix), network.includes(':') ? 'ipv6' : 'ipv4');
}

function isCloudflare(address: string): boolean {
  const ip = unmapIPv4(address);
  const version = isIP(ip);
  return version !== 0 && cloudflare.check(ip, version === 6 ? 'ipv6' : 'ipv4');
}

/** ::ffff:1.2.3.4 is the IPv4 address 1.2.3.4 written as IPv6 */
function unmapIPv4(ip: string): string {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
  return mapped && isIP(mapped) ? mapped : ip;
}

/**
 * Client IP for rate limiting. www.odaidh.dev is proxied through Cloudflare in front of Netlify:
 * Netlify sets x-nf-client-connection-ip to whoever connected to it (normally Cloudflare), and
 * Cloudflare puts the real visitor in cf-connecting-ip. Anyone who connects to Netlify directly can
 * write their own cf-connecting-ip, so it only counts when the connection came from Cloudflare.
 * Without Netlify's header (local dev, other hosts) the remaining headers are used as they are.
 */
export function getClientIp(headers: HeaderReader): string {
  const connection = headers.get('x-nf-client-connection-ip');
  const visitor = headers.get('cf-connecting-ip');
  if (connection) return limitKey(visitor && isCloudflare(connection) ? visitor : connection);
  return limitKey(visitor ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown');
}

/**
 * One home or phone gets a whole IPv6 /64 (2^64 addresses), so counting single IPv6 addresses
 * would give every visitor endless fresh quotas. IPv6 counts per /64 instead, IPv4 per address.
 * Anything that isn't an address shares one 'unknown' bucket.
 */
function limitKey(address: string): string {
  const ip = unmapIPv4(address);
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
