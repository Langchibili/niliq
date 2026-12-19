import assert from 'node:assert/strict';
import test from 'node:test';

import { queueProgressFor } from '../src/services/queue-progress.ts';

test('queue progress thresholds map to red, yellow, blue, then green at first', () => {
  assert.deepEqual(queueProgressFor(100, 100), { percent: 1, color: '#DC2626' });
  assert.deepEqual(queueProgressFor(76, 100), { percent: 25, color: '#EAB308' });
  assert.deepEqual(queueProgressFor(51, 100), { percent: 50, color: '#2563EB' });
  assert.deepEqual(queueProgressFor(4, 100), { percent: 97, color: '#2563EB' });
  assert.deepEqual(queueProgressFor(1, 100), { percent: 100, color: '#16A34A' });
});
