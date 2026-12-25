# Working on @fjell/express-router

## Match the caller to its version

This checkout of `working` contains 4.4.83-dev.0. Check the caller's lockfile and resolved package first. If it uses 5.0.2, open the installed `@fjell/express-router/AGENTS.md` and its adjacent `FJELL_AGENT.json`. For another version, confirm its own declarations and tests before applying guidance.

**[@fjell/express-router 5.0.2](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/AGENTS.md)** · [Contract](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/FJELL_AGENT.json) · [API](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/agent/api.md) · [Integration](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/agent/use.md) · [Checks](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/agent/verify.md) · [Playbook](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/agent/SKILL.md)

Give a coding assistant the [example](https://github.com/fjellgrunn/example-node/blob/e2e65a79e7de063ed90d258fa3e14faca21c11ce/examples/express-router.mts) and ask it to read `createFjellApp` before editing.

> Trace the two requests to /players/0. Which check rejects the conflicting body, and what status reaches the caller? Explain what a request ID proves and where authorization would belong.

In the [Node.js lab](https://github.com/fjellgrunn/example-node/blob/e2e65a79e7de063ed90d258fa3e14faca21c11ce/README.md), run `node scripts/run.mjs --describe express-router` before installation. After a reviewed `npm ci` there, use `node scripts/run.mjs --guide express-router` to verify the installed files. Compile the programs with `npm run build`. Run `npm run example -- express-router` and compare the result with your prediction.

## Earlier example for 5.0.1

[@fjell/express-router@5.0.1](https://www.npmjs.com/package/@fjell/express-router/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda) · [field guide](https://getfjell.com/express-router.html?language=typescript)

Expose scoped Item reads behind an application-controlled request handler and choose what can leave the server.

**When to skip it.** Keep the existing Express middleware if it already owns the wire contract and the service exposes no reusable Item operations.

## Before editing

**Branch differs.** At the time of this check `working` carried `4.4.83-dev.0`. Run this earlier example against the release directly above. Recheck exports and tests before changing this branch.

1. Read the [local decision](guide/index.md) and [integration boundaries](guide/integration.md). Confirm the application's actual version and dependencies.
2. Start with the [consumer example](guide/usage.md). Who checks that the route and body agree? Compare the program's last line with the expected observation.
3. Reproduce against the [focused source tests](guide/playbooks.md) and report the exact revision and Node version. Exercise any new behavior in the application as well as in the library.

TypeScript uses Express. Python and Rust provide a read endpoint. The host authenticates each request and checks independent references.

## Evidence for the change

Read an authorized view, then deny just the referenced player. No hidden fields or reference details may escape.

Include the failing assertion, the smallest change, the passing check and what remains unverified. Keep synthetic fixtures separate from customer data. If you only read the [machine-readable decision](https://getfjell.com/agents/express-router.json), label the result as a proposal.
