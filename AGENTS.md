# Working on @fjell/express-router

[@fjell/express-router@5.0.1](https://www.npmjs.com/package/@fjell/express-router/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda) · [field guide](https://getfjell.com/express-router.html?language=typescript)

Expose scoped Item reads behind an application-controlled request handler and choose what can leave the server.

**When to skip it.** Keep the existing Express middleware if it already owns the wire contract and the service exposes no reusable Item operations.

## Before editing

**Branch differs.** At the time of this check `working` carried `4.4.83-dev.0`. Run the example against the release below. Recheck exports and tests before changing this branch.

1. Read the [local decision](guide/index.md) and [integration boundaries](guide/integration.md). Confirm the application's actual version and dependencies.
2. Start with the [consumer example](guide/usage.md). Who checks that the route and body agree? Compare the program's last line with the expected observation.
3. Reproduce against the [focused source tests](guide/playbooks.md) and report the exact revision and Node version. Exercise any new behavior in the application as well as in the library.

TypeScript uses Express. Python and Rust provide a read endpoint. The host authenticates each request and checks independent references.

## Evidence for the change

Read an authorized view, then deny just the referenced player. No hidden fields or reference details may escape.

Include the failing assertion, the smallest change, the passing check and what remains unverified. Keep synthetic fixtures separate from customer data. If you only read the [machine-readable decision](https://getfjell.com/agents/express-router.json), label the result as a proposal.
