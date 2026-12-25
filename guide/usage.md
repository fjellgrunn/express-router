# Who checks that the route and body agree?

[@fjell/express-router@5.0.1](https://www.npmjs.com/package/@fjell/express-router/v/5.0.1) · [source v5.0.1](https://github.com/fjellgrunn/express-router/tree/caba3c3fc2914266295ca199439c6c131a16ccda) · [field guide](https://getfjell.com/express-router.html?language=typescript)

Fjell’s Express factory adds JSON parsing and a request ID. The application route compares the two identities and rejects a conflict before any storage call.

## Run with a checked lockfile

Use Node.js 22.14+ or 24. In a fresh parent directory run the following. The lab's checkout contains all sixteen exercises. The standalone variant below installs just this example’s inputs.

~~~sh
git clone --depth 1 --branch v0.1.0 https://github.com/fjellgrunn/example-node.git fjell-node-lab
cd fjell-node-lab
node scripts/run.mjs --describe express-router
npm ci
npm test
node scripts/run.mjs --json express-router
~~~

Look for this observation in the JSON result.

> The app parsed JSON and set a request ID. Our route rejected conflicting IDs.

The identity policy is implemented by the example route. A request ID supports tracing and cannot authenticate a caller.

## Run only this program

Start in a new empty directory outside the lab. Save the following as `package.json`. Keep the resulting lockfile for a repeatable run. It pins transitive versions that can change on a new resolution.

~~~json
{
  "name": "club-express-router",
  "private": true,
  "type": "module",
  "version": "0.0.0",
  "dependencies": {
    "@fjell/express-router": "5.0.1",
    "express": "5.3.0"
  },
  "devDependencies": {
    "typescript": "5.9.3",
    "@types/node": "22.20.8",
    "@types/express": "5.0.6"
  }
}
~~~

Save [express-router.mts](https://github.com/fjellgrunn/example-node/blob/a67a9797ed28874a4d0cb6c7c2512ea2673ae076/examples/express-router.mts) alongside the manifest. This listing matches its source at `a67a9797ed28`.

~~~ts
import assert from "node:assert/strict";
import { once } from "node:events";
import { createFjellApp } from "@fjell/express-router";

// Demonstrate the app factory's request ID and JSON middleware on loopback.
const app = createFjellApp({ jsonLimit: "4kb", urlencoded: false });
app.post("/players/:id", (req, res) => {
  const id = req.params.id;
  if (
    !/^(0|[1-9][0-9]*)$/.test(id) ||
    !Number.isSafeInteger(Number(id)) ||
    req.body?.id !== Number(id)
  ) {
    res.status(400).json({ error: "Conflicting player identity" });
    return;
  }
  res.json({
    id: Number(id),
    traced: typeof req.headers["x-request-id"] === "string",
  });
});
const service = app.listen(0, "127.0.0.1");
try {
  await once(service, "listening");
  const addr = service.address();
  assert.ok(addr && typeof addr !== "string");
  const send = (id: number) =>
    fetch("http://127.0.0.1:" + addr.port + "/players/0", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  const ok = await send(0);
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { id: 0, traced: true });
  const rejected = await send(1);
  assert.equal(rejected.status, 400);
  assert.deepEqual(await rejected.json(), { error: "Conflicting player identity" });
  console.log(
    "The app parsed JSON and set a request ID. Our route rejected conflicting IDs.",
  );
} finally {
  service.close();
  service.closeAllConnections();
}
~~~

The two compiler invocations check Bundler resolution and produce a NodeNext build. Check the audit output, including any advisories below the failure threshold.

~~~sh
npm install --package-lock-only
npm ci
npm ls --all
npm audit --audit-level=high
node node_modules/typescript/bin/tsc express-router.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --noEmit --module ESNext --moduleResolution Bundler
node node_modules/typescript/bin/tsc express-router.mts --strict --noUncheckedIndexedAccess --verbatimModuleSyntax --noEmitOnError --target ES2022 --types node --outDir build --module NodeNext
node build/express-router.mjs
~~~

Both variants used synthetic data. The stand-alone program prints the observation above. [Try a related failure case](playbooks.md) or [review the integration](integration.md).
