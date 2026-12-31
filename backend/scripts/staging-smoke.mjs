import { pathToFileURL } from 'node:url';

export function apiOrigin(value, requireHttps = false) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash)
    throw new Error('Use an API URL without credentials, query parameters or fragments.');
  if (
    url.protocol !== 'https:' &&
    (requireHttps || url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname))
  )
    throw new Error('Use HTTPS for staging, or HTTP on localhost for local checks.');
  if (!/^\/api\/v1\/?$/.test(url.pathname)) throw new Error('API base URL must end in /api/v1.');
  return url.origin;
}

export async function checkHealth(baseUrl, requireHttps = false) {
  const origin = apiOrigin(baseUrl, requireHttps);
  const results = [];
  for (const path of ['/api/health', '/api/health/ready']) {
    const start = performance.now();
    const response = await fetch(origin + path, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    const body = await response.json();
    if (!response.ok || body.status !== 'ok')
      throw new Error(path + ' failed with HTTP ' + response.status);
    if (path.endsWith('/ready') && body.info?.database?.status !== 'up')
      throw new Error('Readiness did not confirm database connectivity.');
    results.push({ path, milliseconds: Math.round(performance.now() - start) });
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const results = await checkHealth(
      process.env.STAGING_API_BASE_URL ?? '',
      process.argv.includes('--require-https'),
    );
    for (const result of results) console.log(result.path, 'OK', result.milliseconds + 'ms');
  } catch (error) {
    console.error('Staging smoke check failed:', error.message);
    process.exitCode = 1;
  }
}
