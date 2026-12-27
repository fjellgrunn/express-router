# @fjell/express-router · Node.js example

[npm 5.0.2](https://www.npmjs.com/package/@fjell/express-router/v/5.0.2) · [Release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) · [Manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json)

This branch contains `4.4.83-dev.0`. The example installs **5.0.2** in a new directory. Use the release source above when inspecting its implementation.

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

[API and application responsibilities](integration.md) · [Verification](playbooks.md)
