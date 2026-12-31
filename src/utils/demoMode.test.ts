import assert from 'node:assert/strict';
import test from 'node:test';
import { getAppMode, isDemoQueryActive } from './demoMode';

test('detects ?demo=true and ?demo=1 regardless of casing or other params', () => {
  assert.equal(isDemoQueryActive('?demo=true'), true);
  assert.equal(isDemoQueryActive('?demo=TRUE'), true);
  assert.equal(isDemoQueryActive('?demo=1'), true);
  assert.equal(isDemoQueryActive('?category=Cafe&demo=true&entry=abc'), true);
  assert.equal(isDemoQueryActive('?demo=false'), false);
  assert.equal(isDemoQueryActive('?demo=0'), false);
  assert.equal(isDemoQueryActive('?category=Cafe'), false);
  assert.equal(isDemoQueryActive(''), false);
});

test('resolves app mode with ?demo=true overriding configured Supabase', () => {
  assert.equal(getAppMode('?demo=true', true), 'demo-readonly');
  assert.equal(getAppMode('?demo=true', false), 'demo-readonly');
  assert.equal(getAppMode('', true), 'live');
  assert.equal(getAppMode('?category=Food', true), 'live');
  assert.equal(getAppMode('', false), 'demo-local');
});
