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
