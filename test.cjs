'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { adjust, threadMotion, policyFlags } = require('./prepare.cjs');

const renderer = [
  "const revision = 'pioneer-native-8';",
  '// The watermark animates only on the empty new-chat page. Thread and',
  '// settings pages show the still mark, which saves the per-frame repaint.',
  "return config.motion && route === 'chat' ? 'on' : 'off';"
].join('\n');

test('both chat routes follow the tray switch, other views stay still', () => {
  const patched = threadMotion(renderer);
  const state = new Function('config', 'route', patched);
  for (const route of ['chat', 'thread', 'settings', 'unknown']) {
    assert.equal(state({motion: true}, route), ['chat','thread'].includes(route) ? 'on' : 'off');
    assert.equal(state({motion: false}, route), 'off');
  }
  assert.throws(() => threadMotion(patched));
  assert.throws(() => threadMotion(renderer + renderer));
});

test('manifest patch keeps the unique result check after the guarded selection', () => {
  const guard = '    if ($applications.Count -ne 1) { return $null }';
  const patched = adjust(guard);
  assert.ok(patched.endsWith(guard));
  assert.match(patched, /Count -eq 2/);
  assert.match(patched, /-ceq 'App'/);
  assert.match(patched, /-ceq 'Skydive'/);
  assert.match(patched, /Get-StartApps/);
  assert.throws(() => adjust(guard + guard));
  assert.throws(() => adjust(''));
});

test('only implicit Restricted receives a process-specific option', () => {
  const scopes = ['MachinePolicy','UserPolicy','Process','CurrentUser','LocalMachine'];
  const defaults = Object.fromEntries(scopes.map(k => [k, 'Undefined']));
  assert.deepEqual(policyFlags({...defaults, effective:'Restricted'}), ['-ExecutionPolicy','RemoteSigned']);
  assert.deepEqual(policyFlags({...defaults, effective:'RemoteSigned'}), []);
  for (const key of scopes) {
    for (const rule of ['AllSigned','Restricted']) {
      assert.throws(() => policyFlags({...defaults, [key]:rule, effective:rule}));
    }
  }
  assert.throws(() => policyFlags({}));
});
