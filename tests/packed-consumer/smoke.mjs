import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createErrorHandler, createFjellApp } from '@fjell/express-router';

const app = createFjellApp({ jsonLimit: '128b' });
app.post('/person', (req, res) => {
  res.json({ name: req.body.name, requestId: req.headers['x-request-id'] });
});

const server = app.listen(0, '127.0.0.1');
try {
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/person`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-request-id': 'packed-fixture' },
    body: JSON.stringify({ name: 'Alex Rivera' }),
    signal: AbortSignal.timeout(3000),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { name: 'Alex Rivera', requestId: 'packed-fixture' });

  const oversized = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'a'.repeat(128) }),
    signal: AbortSignal.timeout(3000),
  });
  assert.equal(oversized.status, 413);
  await oversized.arrayBuffer();
} finally {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
// Evaluate a second ESM copy of Core to exercise npm's exact-version nesting.
const { ActionError } = await import(import.meta.resolve('@fjell/core') + '?other-consumer');
const other = new ActionError({
  code: 'VALIDATION_ERROR', message: 'private',
  operation: { type: 'action', name: 'editRoster', params: { secret: 'private' } },
  context: { itemType: 'team' }
});
const handler = createErrorHandler({ logErrors: false });
for (const operation of [null, 'itemAction']) {
  let status, body;
  const res = {
    status(code) { status = code; return this; },
    json(value) { body = value; }
  };
  handler(other, { method: 'POST', path: '/editRoster', headers: {} }, res, assert.fail, operation);
  assert.equal(status, 400);
  assert.deepEqual(body, { success: false, error: { code: 'VALIDATION_ERROR', message: 'Bad Request' } });
}
console.log('PACKED_SMOKE_COMPLETE');
