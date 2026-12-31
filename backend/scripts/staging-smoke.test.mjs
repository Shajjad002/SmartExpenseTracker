import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { apiOrigin, checkHealth } from './staging-smoke.mjs';

test('requires a safe API URL', () => {
  assert.equal(apiOrigin('https://staging.example.com/api/v1'), 'https://staging.example.com');
  assert.throws(() => apiOrigin('http://staging.example.com/api/v1'));
  assert.throws(() => apiOrigin('http://localhost:3000/api/v1', true));
  assert.throws(() => apiOrigin('https://user:pass@example.com/api/v1'));
  assert.throws(() => apiOrigin('https://example.com/api/v1?token=x'));
});

test('checks liveness and database readiness', async () => {
  const server = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json');
    response.end(
      JSON.stringify(
        request.url === '/api/health'
          ? { status: 'ok' }
          : { status: 'ok', info: { database: { status: 'up' } } },
      ),
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const results = await checkHealth('http://127.0.0.1:' + server.address().port + '/api/v1');
    assert.equal(results.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
