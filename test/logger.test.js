'use strict';

const test = require('node:test');
const assert = require('node:assert');

const { createLogger, withRequestId, requestId, requestIdMiddleware } = require('../index.js');

function capture() {
  const lines = [];
  return { stream: { write: (c) => lines.push(JSON.parse(c)) }, lines: lines };
}

test('writes one JSON object per line', () => {
  const c = capture();
  const log = createLogger({ stream: c.stream, timestamp: false, base: { service: 'api' } });
  log.info('hello', { n: 1 });
  assert.strictEqual(c.lines.length, 1);
  assert.deepStrictEqual(c.lines[0], { service: 'api', n: 1, level: 'info', msg: 'hello' });
});

test('level filtering', () => {
  const c = capture();
  const log = createLogger({ stream: c.stream, level: 'warn', timestamp: false });
  log.debug('d');
  log.info('i');
  log.warn('w');
  log.error('e');
  assert.deepStrictEqual(c.lines.map((l) => l.level), ['warn', 'error']);
});

test('child logger adds bindings', () => {
  const c = capture();
  const log = createLogger({ stream: c.stream, timestamp: false });
  log.child({ component: 'db' }).info('connected');
  assert.strictEqual(c.lines[0].component, 'db');
});

test('withRequestId attaches the id to every line', () => {
  const c = capture();
  const log = createLogger({ stream: c.stream, timestamp: false });
  withRequestId('abc', () => {
    log.info('one');
    return Promise.resolve().then(() => log.info('two'));
  }).then(() => {
    assert.strictEqual(c.lines.length, 2);
    assert.strictEqual(c.lines[0].requestId, 'abc');
    assert.strictEqual(c.lines[1].requestId, 'abc');
  });
});

test('requestId is undefined outside a context', () => {
  assert.strictEqual(requestId(), undefined);
});

test('an explicit requestId field wins', () => {
  const c = capture();
  const log = createLogger({ stream: c.stream, timestamp: false });
  withRequestId('ctx', () => log.info('x', { requestId: 'explicit' }));
  assert.strictEqual(c.lines[0].requestId, 'explicit');
});

test('middleware reads the header and echoes it back', () => {
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  let nextCalled = 0;
  requestIdMiddleware()({ headers: { 'x-request-id': 'rid-1' } }, res,
    () => { nextCalled += 1; assert.strictEqual(requestId(), 'rid-1'); });
  assert.strictEqual(nextCalled, 1);
  assert.strictEqual(headers['x-request-id'], 'rid-1');
});

test('middleware generates an id when the header is missing', () => {
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  requestIdMiddleware()({ headers: {} }, res, () => undefined);
  assert.ok(headers['x-request-id'].length > 4);
});
