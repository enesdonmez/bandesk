import { describe, expect, it } from 'vitest';
import security from '../electron/security.cjs';
import { normalizeApiUrl } from '../src/apiUrl';

describe('connection security', () => {
  it('allows HTTPS remotes and HTTP only for localhost API servers', () => {
    expect(normalizeApiUrl('https://team.example.com/')).toBe('https://team.example.com');
    expect(normalizeApiUrl('http://localhost:3001/')).toBe('http://localhost:3001');
    expect(normalizeApiUrl('http://127.0.0.1:3001')).toBe('http://127.0.0.1:3001');
    expect(normalizeApiUrl('http://[::1]:3001')).toBe('http://[::1]:3001');
  });

  it('rejects insecure remote APIs, invalid protocols and URL credentials', () => {
    for (const url of ['http://team.example.com', 'ftp://localhost', 'javascript:alert(1)', 'https://user:pass@example.com', 'https://example.com/?token=x']) {
      expect(() => normalizeApiUrl(url)).toThrow();
    }
  });

  it('opens only valid HTTP and HTTPS external URLs', () => {
    expect(security.allowedExternalUrl('https://example.com/path')).toBe('https://example.com/path');
    expect(security.allowedExternalUrl('http://localhost:3001')).toBe('http://localhost:3001/');
    for (const url of ['javascript:alert(1)', 'file:///etc/passwd', 'https://user:pass@example.com', 'not a URL']) {
      expect(security.allowedExternalUrl(url)).toBeNull();
    }
  });

  it('keeps production CSP scripts and frames restricted while allowing secure APIs', () => {
    expect(security.productionCsp).toContain("script-src 'self'");
    expect(security.productionCsp).toContain("frame-src 'none'");
    expect(security.productionCsp).toContain('https: wss:');
    expect(security.productionCsp).toContain('http://localhost:*');
    expect(security.productionCsp).not.toMatch(/connect-src[^;]*\bhttp:\s/);
  });
});
