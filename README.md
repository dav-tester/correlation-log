# correlation-log

Small JSON logger that carries a request id across async calls, so every line
of one request can be correlated without passing the id around by hand.

## Install

```sh
npm install correlation-log
```

## Usage

```js
const { createLogger, withRequestId, requestIdMiddleware } = require('correlation-log');

const log = createLogger({ level: 'info', base: { service: 'api' } });

app.use(requestIdMiddleware());

app.get('/items', (req, res) => {
  withRequestId(req.headers['x-request-id'], () => {
    log.info('listing items', { page: 1 });
    log.child({ route: '/items' }).warn('slow query');
  });
});
```

Each line is one JSON object with `time`, `level`, `msg`, your fields and
`requestId` when one is active.

## API

| function | description |
| --- | --- |
| `createLogger(options)` | new logger; `child(bindings)` returns a logger with extra fields |
| `withRequestId(id, fn)` | run `fn` with the id attached to every log line |
| `requestId()` | the id of the current async context, if any |
| `requestIdMiddleware(header)` | Express middleware; reads or generates the id and echoes it back |
| `getDefaults()` | current option defaults |

Levels: `debug`, `info`, `warn`, `error`, `silent`.

## License

MIT
