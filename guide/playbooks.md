# @fjell/express-router · Test an integration

[npm 5.0.2](https://www.npmjs.com/package/@fjell/express-router/v/5.0.2) · [Release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) · [Manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json)

This branch contains `4.4.83-dev.0`. The example installs **5.0.2** in a new directory. Use the release source above when inspecting its implementation.

## Verify the release

1. Use an empty directory and the [example program](https://github.com/fjellgrunn/express-router/blob/working/docs/express-router.mjs). Check the output against the example below.
2. Inspect the dependency tree with `npm ls @fjell/express-router` and confirm `5.0.2`. Match the installed version to the [release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) before comparing behavior.
3. Use the same entry number under two accounts. Verify the projected result for the permitted account, then try a malformed ID and a denied request. Test writes only on a router that supports mutations.

A route match supplies parameters. Before calling the adapter, check each parameter, the authenticated scope and the relationship between body and route.

## Check request identity before a write

The app factory parses JSON with a size limit. This local route compares a typed ID with its path segment and rejects a mismatch. A real write also needs authorization and a storage operation.

Save [express-router.mjs](https://github.com/fjellgrunn/express-router/blob/working/docs/express-router.mjs) in an empty directory. Run the following with Node.js 22.14+ or 24 and npm.

```sh
npm install --save-exact @fjell/express-router@5.0.2
node express-router.mjs
```

```js
import { once } from "node:events";
import { createFjellApp } from "@fjell/express-router";

const app = createFjellApp({ jsonLimit: "4kb", urlencoded: false });
app.post("/entries/:id", (req, res) => {
  const id = req.body?.id;
  const valid = Number.isSafeInteger(id) && String(id) === req.params.id;
  res.sendStatus(valid ? 200 : 400);
});
const server = app.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/entries/0";
  const send = id => fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  console.log((await send(0)).status, (await send(1)).status);
} finally {
  server.close();
  server.closeAllConnections();
}
```

Expected output

```text
200 400
```

## Review a change

Check the consumer’s lockfile and the selected operation before editing. Reproduce the failing case in isolation. Keep a regression test for both success and failure. Compare the observable result and generated requests or stored values with the previous release before rollout.

[API reference](https://getfjell.com/express-router.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-express-router) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-express-router) · [Tests](https://getfjell.com/express-router.html?language=typescript#reference-check)
