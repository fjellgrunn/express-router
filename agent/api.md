# Source map · @fjell/express-router 5.0.2

Resolve `@fjell/express-router` in the consuming workspace. Check the exact export map, declarations and ESM entry point before generating an import.

## Start here

- [`createFjellApp`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/src/createApp.ts#L14) · declaration

Check the parsing and request context supplied by the app factory. In your handler bind the authenticated account and compare the route ID with any body ID. Make that handler comparison explicit in tests.

Use these anchors to inspect the declarations and the relevant examples in a single revision. A file path is a reference for reading source. It does not grant a supported deep import. Confirm argument and return types before editing the caller.

## Read a check before implementing

- [`createFjellApp`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L5)
- [`applies JSON body parser by default`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L16)
- [`parses urlencoded bodies by default`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L30)
- [`can disable urlencoded parser`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L46)
- [`respects custom jsonLimit (returns 413 for large payloads)`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L64)
- [`attempts to enable CORS and warns if cors package is missing`](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts#L80)

The [reference file](https://github.com/fjellgrunn/express-router/blob/caba3c3fc2914266295ca199439c6c131a16ccda/tests/createApp.test.ts) comes from `caba3c3fc2914266295ca199439c6c131a16ccda`. Its SHA-256 is `0d233c2718800017f11c51b006a8437096ca91f579a3c26d57a2013b4166ee77`. Compare the complete file at that commit with the recorded bytes if there is a version discrepancy.

## Catch the wrong result

Send a body naming B/0 to the route for A/0. Observe a rejection and zero calls to the writer. Repeat without permission.

[Run the source checks](verify.md) · [Plan an integration](use.md)
