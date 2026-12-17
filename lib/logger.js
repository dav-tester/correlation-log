'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

const defaults = {
  level: 'info',
  base: {},
  stream: null,
  timestamp: true,
};

const storage = new AsyncLocalStorage();

function configure(partial) {
  if (partial && typeof partial === 'object') Object.assign(defaults, partial);
}

function getDefaults() {
  return Object.assign({}, defaults);
}

function requestId() {
  const store = storage.getStore();
  return (store && store.requestId) || undefined;
}

function withRequestId(id, fn) {
  return storage.run({ requestId: String(id) }, fn);
}

function createLogger(options) {
  const opts = Object.assign({}, defaults, options || {});
  const threshold = LEVELS[opts.level] === undefined ? LEVELS.info : LEVELS[opts.level];
  const stream = opts.stream || process.stdout;

  function write(level, msg, fields) {
    if (LEVELS[level] < threshold) return;
    const record = Object.assign({}, opts.base, fields || {});
    if (opts.timestamp) record.time = new Date().toISOString();
    record.level = level;
    const rid = requestId();
    if (rid !== undefined && record.requestId === undefined) record.requestId = rid;
    record.msg = typeof msg === 'string' ? msg : JSON.stringify(msg);
    stream.write(JSON.stringify(record) + '\n');
  }

  const logger = {
    debug: (msg, fields) => write('debug', msg, fields),
    info: (msg, fields) => write('info', msg, fields),
    warn: (msg, fields) => write('warn', msg, fields),
    error: (msg, fields) => write('error', msg, fields),
    child: (bindings) => createLogger(Object.assign({}, opts, {
      base: Object.assign({}, opts.base, bindings || {}),
    })),
  };
  return logger;
}

function requestIdMiddleware(header) {
  const name = header || 'x-request-id';
  return function correlationMiddleware(req, res, next) {
    let id = req && req.headers ? req.headers[name] : undefined;
    if (!id) {
      id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    }
    if (res && typeof res.setHeader === 'function') {
      res.setHeader('x-request-id', id);
    }
    return withRequestId(id, () => next());
  };
}

module.exports = {
  createLogger: createLogger,
  withRequestId: withRequestId,
  requestId: requestId,
  requestIdMiddleware: requestIdMiddleware,
  configure: configure,
  getDefaults: getDefaults,
  LEVELS: LEVELS,
};
