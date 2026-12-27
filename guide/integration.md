# @fjell/express-router · Integration

[npm 5.0.2](https://www.npmjs.com/package/@fjell/express-router/v/5.0.2) · [Release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) · [Manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json)

This branch contains `4.4.83-dev.0`. The example installs **5.0.2** in a new directory. Use the release source above when inspecting its implementation.

## Expose Item operations with Express

Parse the root-first path /accounts/A/entries/0 into an entry key with numeric ID 0 under account A. Require agreement between route and request body for mutations. Supply authentication, input limits and error mapping in the host.

| API | Use |
| --- | --- |
| `createFjellApp` | Create the Express application. Apply authentication and request limits before exposing operations. |
| `PItemRouter`, `CItemRouter` | Select a router for a primary or contained key. Map path parameters to the expected ID types. |
| `createErrorHandler` | Map failures at the HTTP boundary. Review which details can reach the client. |

A route match supplies parameters. Before calling the adapter, check each parameter, the authenticated scope and the relationship between body and route.

## Direct dependencies

Declared Fjell dependencies in the [release manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json).

- [`@fjell/core`](https://getfjell.com/core.html?language=typescript) · `5.0.3`
- [`@fjell/lib`](https://getfjell.com/lib.html?language=typescript) · `5.0.4`
- [`@fjell/logging`](https://getfjell.com/logging.html?language=typescript) · `5.0.2`
- [`@fjell/registry`](https://getfjell.com/registry.html?language=typescript) · `5.0.3`
- [`@fjell/validation`](https://getfjell.com/validation.html?language=typescript) · `5.0.3`

## Related APIs

- [Request and response handling](https://getfjell.com/http-api.html?language=typescript)
- [Validate a change before writing](https://getfjell.com/lib.html?language=typescript)
- [Validate the full key before a lookup](https://getfjell.com/validation.html?language=typescript)
- [Resolve an operation by coordinate](https://getfjell.com/registry.html?language=typescript)

[Run the example](usage.md) · [Verify the result](playbooks.md)
