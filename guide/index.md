# @fjell/express-router in a team roster

[@fjell/express-router@5.0.1](https://www.npmjs.com/package/@fjell/express-router/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda) · [field guide](https://getfjell.com/express-router.html?language=typescript)

**Branch differs.** At the time of this check `working` carried `4.4.83-dev.0`. Run the example against the release below. Recheck exports and tests before changing this branch.

## Who checks that the route and body agree?

Fjell’s Express factory adds JSON parsing and a request ID. The application route compares the two identities and rejects a conflict before any storage call.

| Decision | Criterion |
| --- | --- |
| Choose this library | Expose scoped Item reads behind an application-controlled request handler and choose what can leave the server. |
| Keep it simpler | Keep the existing Express middleware if it already owns the wire contract and the service exposes no reusable Item operations. |
| Responsibility of the caller | TypeScript uses Express. Python and Rust provide a read endpoint. The host authenticates each request and checks independent references. |

## Choose a starting point

- [Run one program](usage.md) from a clean consumer. Expected result — The app parsed JSON and set a request ID. Our route rejected conflicting IDs.
- [Trace the interfaces](integration.md) to see what belongs in the surrounding application.
- [Check the source and plan a failure case](playbooks.md) against the verified release.
- [Read the field books](https://getfjell.com/books.html#route-api) · Which fields and identifiers should cross a public interface?

[Decision data](https://getfjell.com/agents/express-router.json) · [All sixteen exercises](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json)
