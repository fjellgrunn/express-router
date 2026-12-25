# Connecting @fjell/express-router

**Branch differs.** At the time of this check `working` carried `4.4.83-dev.0`. Run the example against the release below. Recheck exports and tests before changing this branch.

## Where it fits

Expose scoped Item reads behind an application-controlled request handler and choose what can leave the server. TypeScript uses Express. Python and Rust provide a read endpoint. The host authenticates each request and checks independent references.

The [example](usage.md) makes one point observable. Fjell’s Express factory adds JSON parsing and a request ID. The application route compares the two identities and rejects a conflict before any storage call. The identity policy is implemented by the example route. A request ID supports tracing and cannot authenticate a caller.

## Two connections to consider

| Neighbor | How the application uses it |
| --- | --- |
| [@fjell/validation](https://getfjell.com/validation.html?language=typescript) | Check numeric identifiers and the entire parent chain before the first data call. |
| [@fjell/lib](https://getfjell.com/lib.html?language=typescript) | Dispatch an authorized request to one operation. Enforce the same business rule when a worker calls it directly. |

These are design choices. The actual direct Fjell relationships in the [release manifest](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/package.json) are listed below.

[@fjell/core](https://getfjell.com/core.html?language=typescript), [@fjell/lib](https://getfjell.com/lib.html?language=typescript), [@fjell/logging](https://getfjell.com/logging.html?language=typescript), [@fjell/registry](https://getfjell.com/registry.html?language=typescript), [@fjell/validation](https://getfjell.com/validation.html?language=typescript).

## Try the boundary in your application

Read an authorized view, then deny just the referenced player. No hidden fields or reference details may escape.

Check an outcome and its side effects separately. Keep the authorization decision with the application. [Read the related chapters](https://getfjell.com/books.html#route-api) or [run the focused checks](playbooks.md).
