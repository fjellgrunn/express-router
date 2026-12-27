# @fjell/express-router · Integration

Connects Express routes to operations on primary and contained records. Application code controls authentication, authorization and which fields the endpoint returns.

[npm 5.0.2](https://www.npmjs.com/package/@fjell/express-router/v/5.0.2) · [Release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) · [Manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json)

This branch contains `4.4.83-dev.0`. The example installs **5.0.2** in a new directory. Use the release source above when inspecting its implementation.

[Install](../guide/usage.md) · [API](../guide/integration.md) · [Verification](../guide/playbooks.md)

## Expose Item operations with Express

Parse the root-first path /accounts/A/entries/0 into an entry key with numeric ID 0 under account A. Require agreement between route and request body for mutations. Supply authentication, input limits and error mapping in the host.

| API | Use |
| --- | --- |
| `createFjellApp` | Create the Express application. Apply authentication and request limits before exposing operations. |
| `PItemRouter`, `CItemRouter` | Select a router for a primary or contained key. Map path parameters to the expected ID types. |
| `createErrorHandler` | Map failures at the HTTP boundary. Review which details can reach the client. |

A route match supplies parameters. Before calling the adapter, check each parameter, the authenticated scope and the relationship between body and route.

## Direct dependencies

Declared Fjell dependencies in the [release manifest](https://github.com/fjellgrunn/express-router/blob/e693be0ea2e463d984edb14b282f9ff63a6a84b5/package.json).

- [`@fjell/core`](https://getfjell.com/core.html?language=typescript) · `5.0.3`
- [`@fjell/lib`](https://getfjell.com/lib.html?language=typescript) · `5.0.4`
- [`@fjell/logging`](https://getfjell.com/logging.html?language=typescript) · `5.0.2`
- [`@fjell/registry`](https://getfjell.com/registry.html?language=typescript) · `5.0.3`
- [`@fjell/validation`](https://getfjell.com/validation.html?language=typescript) · `5.0.3`

## Verify the release

1. Use an empty directory and the [example program](https://github.com/fjellgrunn/express-router/blob/working/docs/express-router.mjs). Check the output against the expected output.
2. Inspect the dependency tree with `npm ls @fjell/express-router` and confirm `5.0.2`. Match the installed version to the [release source](https://github.com/fjellgrunn/express-router/tree/e693be0ea2e463d984edb14b282f9ff63a6a84b5) before comparing behavior.
3. Use the same entry number under two accounts. Verify the projected result for the permitted account, then try a malformed ID and a denied request. Test writes only on a router that supports mutations.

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

## Related APIs

- [Request and response handling](https://getfjell.com/http-api.html?language=typescript)
- [Validate a change before writing](https://getfjell.com/lib.html?language=typescript)
- [Validate the full key before a lookup](https://getfjell.com/validation.html?language=typescript)
- [Resolve an operation by coordinate](https://getfjell.com/registry.html?language=typescript)

[API reference](https://getfjell.com/express-router.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-express-router) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-express-router) · [Tests](https://getfjell.com/express-router.html?language=typescript#reference-check)

<details>
<summary>Earlier API examples and project notes</summary>

## Installation

```bash
npm install @fjell/express-router
```

Or with npm:

```bash
npm install @fjell/express-router
```

## Quick Start

```typescript
import { PItemRouter, createRegistry } from '@fjell/express-router';
import { Item } from '@fjell/core';
import express from 'express';

// Define your data model
interface User extends Item<'user'> {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'guest';
}

// Create Express app and registry
const app = express();
const registry = createRegistry();

// Create instance and router
const userInstance = registry.getInstance(
  'user',
  userOperations, // Your business logic implementation
  userOptions     // Configuration options
);

const userRouter = new PItemRouter(userInstance, 'user');

// Mount router - automatically creates CRUD endpoints
app.use('/api/users', userRouter.getRouter());

// Start server
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
```

This automatically creates the following endpoints:

- `GET /api/users` - List all users
- `GET /api/users/:userPk` - Get specific user
- `POST /api/users` - Create new user
- `PUT /api/users/:userPk` - Update user
- `DELETE /api/users/:userPk` - Delete user

## Core Concepts

### Router Types

**PItemRouter** - For primary entities that exist independently:
```typescript
const userRouter = new PItemRouter(userInstance, 'user');
const productRouter = new PItemRouter(productInstance, 'product');
```

**CItemRouter** - For child entities that belong to parent entities:
```typescript
const orderRouter = new PItemRouter(orderInstance, 'order');
const orderItemRouter = new CItemRouter(orderItemInstance, 'orderItem', orderRouter);
```

### Hierarchical Routing

Create nested routes for complex relationships:

```typescript
// Organization -> Department -> Employee hierarchy
const orgRouter = new PItemRouter(orgInstance, 'organization');
const deptRouter = new CItemRouter(deptInstance, 'department', orgRouter);
const empRouter = new CItemRouter(empInstance, 'employee', deptRouter);

// Mount hierarchical routes
app.use('/api/organizations', orgRouter.getRouter());
app.use('/api/organizations/:organizationPk/departments', deptRouter.getRouter());
app.use('/api/organizations/:organizationPk/departments/:departmentPk/employees', empRouter.getRouter());
```

This creates endpoints like:
- `GET /api/organizations/org-1/departments/dept-1/employees`
- `POST /api/organizations/org-1/departments/dept-1/employees`
- `GET /api/organizations/org-1/departments/dept-1/employees/emp-1`

## Advanced Usage

### Custom Business Logic

Add custom routes alongside automatic CRUD operations:

```typescript
const router = userRouter.getRouter();

// Add custom business logic routes
router.get('/analytics', async (req, res) => {
  const analytics = await userInstance.operations.getAnalytics();
  res.json(analytics);
});

router.post('/:userPk/activate', async (req, res) => {
  const userPk = req.params.userPk;
  const user = await userInstance.operations.activate(userPk);
  res.json(user);
});

app.use('/api/users', router);
```

### Middleware Integration

Add Express middleware for authentication, validation, and more:

```typescript
import { authenticate, authorize, validateRequest } from './middleware';

// Global middleware
app.use(express.json());
app.use(authenticate);

// Router-specific middleware
const protectedRouter = userRouter.getRouter();
protectedRouter.use(authorize(['admin', 'user']));
protectedRouter.use('/sensitive-endpoint', validateRequest);

app.use('/api/users', protectedRouter);
```

### Error Handling

Built-in error handling with proper HTTP status codes:

```typescript
// Automatic error responses for common scenarios:
// 404 - Entity not found
// 400 - Invalid request data
// 500 - Internal server errors

// Custom error handling
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});
```

## Data Model Requirements

Your data models must extend the Fjell `Item` interface:

```typescript
import { Item, UUID } from '@fjell/core';

interface User extends Item<'user'> {
  id: string;
  name: string;
  email: string;
  // ... other properties
}

interface Order extends Item<'order'> {
  id: string;
  customerId: string;
  total: number;
  // ... other properties
}

interface OrderItem extends Item<'orderItem', 'order'> {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  // ... other properties
}
```

## Configuration

Configure your instances with business operations and options:

```typescript
const userInstance = registry.getInstance(
  'user',
  {
    // Business operations implementation
    create: async (item) => { /* create logic */ },
    get: async (pk) => { /* get logic */ },
    update: async (pk, updates) => { /* update logic */ },
    delete: async (pk) => { /* delete logic */ },
    list: async (query) => { /* list logic */ },
    // ... other operations
  },
  {
    // Configuration options
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'],
    validation: { /* validation rules */ },
    facets: { /* custom facets */ },
    actions: { /* custom actions */ },
    // ... other options
  }
);
```

## Examples

This package includes comprehensive examples in the `examples/` directory:

- **`basic-router-example.ts`** - Start here for fundamental usage patterns
- **`nested-router-example.ts`** - Hierarchical data management with organizations/departments/employees
- **`full-application-example.ts`** - Production-ready e-commerce application

Run examples:

```bash
# Basic example
npx tsx examples/basic-router-example.ts

# Nested routing example
npx tsx examples/nested-router-example.ts

# Full application example
npx tsx examples/full-application-example.ts
```

## API Reference

### PItemRouter<T, S>

Primary item router for top-level entities.

**Constructor**
```typescript
new PItemRouter<T, S>(instance: Instance<T, S>, keyType: S, options?: ItemRouterOptions)
```

**Methods**
- `getRouter(): Router` - Get Express router instance
- `getPkType(): S` - Get primary key type
- `createItem(req, res)` - Handle POST requests
- `getItem(req, res)` - Handle GET requests for single items
- `updateItem(req, res)` - Handle PUT requests
- `deleteItem(req, res)` - Handle DELETE requests

### CItemRouter<T, S, L1, ...>

Child item router for nested entities.

**Constructor**
```typescript
new CItemRouter<T, S, L1>(
  instance: Instance<T, S, L1>,
  keyType: S,
  parentRouter: ItemRouter<L1>,
  options?: ItemRouterOptions
)
```

Inherits all methods from `ItemRouter` with additional parent-child relationship handling.

### createRegistry()

Factory function to create a new registry instance for managing multiple routers.

```typescript
const registry = createRegistry();
const instance = registry.getInstance(keyType, operations, options);
```

## Requirements

- Node.js >= 21
- TypeScript >= 5.0
- Express.js >= 5.0

## Dependencies

- `@fjell/core` - Core Fjell framework types and utilities
- `@fjell/lib` - Fjell library components
- `@fjell/logging` - Structured logging for Fjell applications
- `@fjell/registry` - Registry management for Fjell instances
- `express` - Express.js web framework
- `deepmerge` - Deep object merging utility

## Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests to our repository.

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Ensure all tests pass
5. Submit a pull request

## License

Licensed under the Apache License 2.0. See the LICENSE file for details.

## Support

- **Documentation**: [Full documentation and guides](../docs/)
- **Examples**: [Comprehensive examples](../examples/)
- **Issues**: [GitHub Issues](https://github.com/getfjell/express-router/issues)
- **Discussions**: [GitHub Discussions](https://github.com/getfjell/express-router/discussions)

</details>
