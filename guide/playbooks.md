# @fjell/express-router playbook

[@fjell/express-router@5.0.1](https://www.npmjs.com/package/@fjell/express-router/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda) · [field guide](https://getfjell.com/express-router.html?language=typescript)

**Branch differs.** At the time of this check `working` carried `4.4.83-dev.0`. Run the example against the release below. Recheck exports and tests before changing this branch.

## 1. Decide before adding a dependency

Expose scoped Item reads behind an application-controlled request handler and choose what can leave the server. Keep the existing Express middleware if it already owns the wire contract and the service exposes no reusable Item operations.

Read the [decision record](https://getfjell.com/agents/express-router.json) or run `node src/cli.mjs explain express-router typescript` in [Navigator v0.2.0](https://github.com/fjellgrunn/navigator/tree/v0.2.0). The decision includes a proposed test. An adviser cannot certify the environment where your application will run.

## 2. Reproduce one behavior

Follow [the consumer run](usage.md). Match the package version, source SHA-256 and observation from `node scripts/run.mjs --json express-router` with the [pinned recipe](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/recipes.json). If the dependency tree differs, record it before changing any code.

The identity policy is implemented by the example route. A request ID supports tracing and cannot authenticate a caller.

## 3. Check the source

Use Node.js 22.14+ or 24 in a fresh folder. The checked source revision is `caba3c3fc2914266295ca199439c6c131a16ccda`.

~~~sh
git clone --depth 1 --branch v5.0.1 https://github.com/fjellgrunn/express-router.git inspect-express-router
cd inspect-express-router
test "$(git rev-parse HEAD)" = "caba3c3fc2914266295ca199439c6c131a16ccda" || exit 1
npm ci
node node_modules/vitest/vitest.mjs run tests/WriteIdentityHttp.test.ts tests/ItemActionErrors.test.ts
~~~

This focused run passed **31 tests** on each of Node.js 22.24 and 24.24. The consumer above runs against npm. The tests here exercise a source checkout.

- [tests/WriteIdentityHttp.test.ts](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/WriteIdentityHttp.test.ts)
- [tests/ItemActionErrors.test.ts](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/ItemActionErrors.test.ts)

## 4. Extend the exercise

Test a valid request, a conflicting body and an unauthorized owner through the real router. Distinguish parse errors from missing records. Count writes, check the response allowlist and keep private context out of logs.

This is a proposed application check. Record the setup, inputs, observations and any remaining differences. State whether the backing service was real, emulated or absent.
