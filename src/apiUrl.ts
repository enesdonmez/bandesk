const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function normalizeApiUrl(value: string): string {
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error('Geçerli bir HTTP sunucu adresi girin.'); }
  const local = localHosts.has(url.hostname.toLowerCase());
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) || url.username || url.password || url.search || url.hash) {
    throw new Error('Uzak sunucular için HTTPS adresi kullanın. HTTP yalnızca localhost için kullanılabilir.');
  }
  return url.href.replace(/\/$/, '');
}
