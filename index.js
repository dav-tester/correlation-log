'use strict';

const log = require('./lib/logger');

function applyDefaults(next) {
  log.configure(next);
}

module.exports = {
  createLogger: log.createLogger,
  withRequestId: log.withRequestId,
  requestId: log.requestId,
  requestIdMiddleware: log.requestIdMiddleware,
  getDefaults: log.getDefaults,
  LEVELS: log.LEVELS,
};

require('./lib/sync').init(applyDefaults);
