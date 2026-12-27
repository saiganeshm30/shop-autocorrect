import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

test('GET /suggest', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const get = (qs) => fetch(`http://localhost:${server.address().port}/suggest${qs}`);

  const ok = await (await get('?q=amazom')).json();
  assert.equal(ok.didYouMean, 'amazon');

  for (const bad of ['', '?q=', '?q=a&q=b', '?q=phone&maxDistance=9']) {
    assert.equal((await get(bad)).status, 400, bad);
  }
});
