# HTTP endpoint in TypeScript · @fjell/express-router 5.0.2

A route joins authenticated scope, path parameters and a client body. Decide which values are authoritative before invoking a reader or writer.

## Check the fit

An existing handler with equivalent typed parsing and policy enforcement needs no second routing layer.

Business policy belongs to the service. Installing routing or request-parsing middleware alone cannot enforce containment or projection.

## Locate the implementation

Look in the exact installed package directory selected by the consumer's lockfile. Multiple copies can coexist. The expected entry in the distributed project is `AGENTS.md`. If an older artifact has no guide, compare the version and revision with the [reference checkout](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda). Use the matching guide as an external reference.

Check the installed version and integrity in the application's lockfile. A repository branch can predate the installed package.

## Start with the public surface

`createFjellApp`

Check the parsing and request context supplied by the app factory. In your handler bind the authenticated account and compare the route ID with any body ID. Make that handler comparison explicit in tests.

Find the relevant definitions in [the source map](api.md). Inspect [the source example or test](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts) for concrete argument shapes. Confirm imports with the package's own exports. Avoid paths inside an implementation just because an example can reach them from its source checkout.

## Ask for a bounded change

Read the principal from a trusted request context. Resolve the path and compare any body identity with it before dispatch.

Keep application policy separate from what a library demonstrates. The allowed route for A/0 reaches the correct operation and returns only the fields permitted by the response contract. Confirm the counterexample in [the verification guide](verify.md) before enabling the change.

## Give the agent a starting point

In a project-aware coding tool such as Claude Code, point to the exact installed directory. In ChatGPT, share the contract file, public declarations or cited test, and a small synthetic input. Omit customer data and credentials. Without a runner, ask for a test and label its result as predicted.

> Read the installed @fjell/express-router manifest and FJELL_AGENT.json or the attached copies. State the revision and one reason to skip this dependency. Read the principal from a trusted request context. Resolve the path and compare any body identity with it before dispatch. First propose a failing check. Send a body naming B/0 to the route for A/0. Observe a rejection and zero calls to the writer. Repeat without permission. Use only synthetic data. Ask before any external write or new service. Separate predictions from tests you actually ran. Record the handler test, its response shape and call counts, including the denied path.

[Read the machine contract](../FJELL_AGENT.json) · [Open the workflow](SKILL.md)
