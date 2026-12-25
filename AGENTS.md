# Using @fjell/express-router 5.0.2 with an agent

A route joins authenticated scope, path parameters and a client body. Decide which values are authoritative before invoking a reader or writer.

**Read first.** Open [FJELL_AGENT.json](FJELL_AGENT.json) beside this file. Check `distribution` against the application before selecting `createFjellApp`. Check the installed version and integrity in the application's lockfile. A repository branch can predate the installed package.

Check the parsing and request context supplied by the app factory. In your handler bind the authenticated account and compare the route ID with any body ID. Make that handler comparison explicit in tests.

**Skip it when appropriate.** An existing handler with equivalent typed parsing and policy enforcement needs no second routing layer.

**First test.** Send a body naming B/0 to the route for A/0. Observe a rejection and zero calls to the writer. Repeat without permission.

Choose the [API references](agent/api.md), [integration guide](agent/use.md), [verification steps](agent/verify.md) or [task instructions](agent/SKILL.md). Use the source instructions only in a matching checkout. This guidance grants no access or permission to change a service.
