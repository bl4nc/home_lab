import { Request } from 'express';
import { isIP } from 'node:net';

function normalizeHost(rawHost: string): string {
  const firstHost = rawHost.split(',')[0].trim().toLowerCase();
  if (!firstHost) {
    return '';
  }

  if (firstHost.startsWith('[')) {
    const closingBracket = firstHost.indexOf(']');
    if (closingBracket > 0) {
      return firstHost.slice(1, closingBracket);
    }
  }

  const colonCount = (firstHost.match(/:/g) ?? []).length;
  if (colonCount === 1) {
    return firstHost.split(':')[0];
  }

  return firstHost;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  if (parts[0] === 10) {
    return true;
  }

  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) {
    return true;
  }

  if (parts[0] === 192 && parts[1] === 168) {
    return true;
  }

  if (parts[0] === 127) {
    return true;
  }

  return false;
}

function isLocalIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  return (
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80')
  );
}

export function resolveLocalHosts(localHostsRaw?: string): Set<string> {
  const hosts = new Set<string>(['localhost', '127.0.0.1', '::1']);

  for (const host of (localHostsRaw ?? '').split(',')) {
    const trimmed = host.trim().toLowerCase();
    if (trimmed) {
      hosts.add(trimmed);
    }
  }

  return hosts;
}

export function extractRequestHost(req: Request): string {
  const forwardedHostHeader = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(forwardedHostHeader)
    ? forwardedHostHeader[0]
    : forwardedHostHeader;
  const hostHeader = forwardedHost ?? req.headers.host ?? '';

  return normalizeHost(String(hostHeader));
}

export function isLocalRequest(req: Request, allowedHosts: Set<string>): boolean {
  const host = extractRequestHost(req);
  if (!host) {
    return false;
  }

  if (allowedHosts.has(host)) {
    return true;
  }

  const ipVersion = isIP(host);
  if (ipVersion === 4) {
    return isPrivateIpv4(host);
  }

  if (ipVersion === 6) {
    return isLocalIpv6(host);
  }

  return false;
}
