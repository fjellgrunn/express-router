import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createFjellApp } from '@fjell/express-router';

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
console.log('PACKED_SMOKE_COMPLETE');