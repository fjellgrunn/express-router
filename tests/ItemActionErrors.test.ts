import {
  ActionError, DuplicateError, ErrorInfo, ValidationError as InvalidAction, NotFoundError as MissingItem, PermissionError
} from '@fjell/core';
import { Library, NotFoundError, ValidationError } from '@fjell/lib';
import { Item } from '@fjell/types';
import express, { Request, Response } from 'express';
import { once } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { CItemRouter, ErrorHandlerOptions, PItemRouter } from '../src/index.js';

vi.unmock('@fjell/lib');

const info = (code: string): ErrorInfo => ({
  code,
  message: 'private-message',
  operation: { type: 'action', name: 'removeProduct', params: { payload: 'private-payload' } },
  context: { itemType: 'draft', key: { primary: 'private-record' } },
  details: { retryable: false, conflictingValue: 'private-detail' },
  technical: { timestamp: new Date().toISOString(), stackTrace: 'private-trace', cause: 'private-cause' }
});

function routers(action: () => Promise<never>, options: ErrorHandlerOptions, local = false) {
  function library<S extends string, P extends string = never>() {
    type TestLibrary = Library<Item<S, P>, S, P>;
    const stub: {
      operations: Pick<TestLibrary['operations'], 'action'>;
      options: Pick<TestLibrary['options'], 'actions'>;
    } = {
      operations: { action },
      options: { actions: { removeProduct: action } }
    };
    return stub as TestLibrary;
  }
  const routerOptions = { errorHandler: options, ...(local && { actions: { removeProduct: action } }) };
  const parent = new PItemRouter(library<'team'>(), 'team', routerOptions);
  const child = new CItemRouter(library<'draft', 'team'>(), 'draft', parent, routerOptions);
  parent.addChildRouter('drafts', child.getRouter());
  return { child, parent };
}

async function send(error: unknown, local = false, primary = false, options: ErrorHandlerOptions = {}) {
  const externalWrite = vi.fn();
  const action = vi.fn(async () => {
    const products = ['one'];
    if (products.length === 1) throw error;
    externalWrite();
    throw new Error('unexpected write');
  });
  const { parent } = routers(action, {
    includeStackTrace: true, logErrors: false, logRequestBody: true, ...options
  }, local);
  const app = express();
  app.use(express.json());
  app.use('/teams', parent.getRouter());
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No server address');
    const path = primary ? '/teams/private-team' : '/teams/private-team/drafts/private-draft';
    const response = await fetch(`http://127.0.0.1:${address.port}${path}/removeProduct?key=private-query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-request-id': 'private-header' },
      body: JSON.stringify({ id: 'private-body' })
    });
    expect(action).toHaveBeenCalledTimes(1);
    expect(externalWrite).not.toHaveBeenCalled();
    const body = await response.json();
    expect(JSON.stringify(body)).not.toMatch(/private-|stack|params|payload|context|technical/);
    return { status: response.status, body };
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

describe('HTTP item action errors', () => {
  it.each([
    [new InvalidAction('private-details'), 400, 'VALIDATION_ERROR'],
    [new PermissionError('private-message', 'private-permission'), 403, 'PERMISSION_DENIED'],
    [new MissingItem('private-message', 'draft', 'private-id'), 404, 'NOT_FOUND'],
    [new DuplicateError('private-message', 0), 409, 'DUPLICATE_ERROR']
  ] as const)('recognizes concrete Fjell error classes (%#)', async (error, status, code) => {
    const result = await send(error);
    expect(result).toMatchObject({ status, body: { success: false, error: { code } } });
  });

  it.each([
    ['VALIDATION_ERROR', 400, 'Bad Request'],
    ['UNAUTHORIZED', 401, 'Unauthorized'],
    ['PERMISSION_ERROR', 403, 'Forbidden'],
    ['NOT_FOUND', 404, 'Not Found'],
    ['ACTION_NOT_FOUND', 404, 'Not Found'],
    ['DUPLICATE_ERROR', 409, 'Conflict'],
    ['BUSINESS_LOGIC_ERROR', 422, 'Unprocessable Entity'],
    ['RATE_LIMIT_EXCEEDED', 429, 'Too Many Requests']
  ] as const)('returns a safe %s through a contained action', async (code, status, message) => {
    const result = await send(new ActionError(info(code)));
    expect(result).toEqual({ status, body: { success: false, error: { code, message } } });
  });

  it('accepts an ActionError from a different constructor without serializing its details', async () => {
    class OtherCopy extends Error {
      readonly name = 'ActionError';
      readonly errorInfo = info('PERMISSION_DENIED');
      toJSON = vi.fn(() => this.errorInfo);
    }
    const error = new OtherCopy('private-message');
    expect(error).not.toBeInstanceOf(ActionError);
    expect(await send(error)).toEqual({
      status: 403, body: { success: false, error: { code: 'PERMISSION_DENIED', message: 'Forbidden' } }
    });
    expect(error.toJSON).not.toHaveBeenCalled();
  });

  it('does not treat a plain body or an unrelated error as a Fjell exception', async () => {
    const fields = { name: 'ActionError', errorInfo: info('VALIDATION_ERROR') };
    for (const value of [fields, Object.assign(new Error(), fields)]) {
      expect((await send(value)).status).toBe(500);
    }
  });

  it.each([new Error('private-message'), new ActionError(info('private-code')),
    new ActionError(info('constructor')), 'private-value', null])('handles unknown failures safely (%#)', async error => {
    expect(await send(error, true)).toEqual({
      status: 500, body: { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal Server Error' } }
    });
  });

  it('uses the configured mapper before sanitizing a primary router action', async () => {
    const original = new Error('private-message');
    const mapper = vi.fn(() => info('VALIDATION_ERROR'));
    expect(await send(original, true, true, { customErrorMapper: mapper })).toEqual({
      status: 400, body: { success: false, error: { code: 'VALIDATION_ERROR', message: 'Bad Request' } }
    });
    expect(mapper).toHaveBeenCalledExactlyOnceWith(original);
  });

  it('maps numeric statuses and discards arbitrary fields', async () => {
    expect(await send({ statusCode: 409, key: 'private-key' })).toEqual({
      status: 409, body: { success: false, error: { code: 'DUPLICATE_ERROR', message: 'Conflict' } }
    });
  });

  it('maps library validation and missing-record failures', async () => {
    const coordinate = { kta: ['draft'] as ['draft'], scopes: [] };
    const invalid = new ValidationError<'draft', never, never, never, never, never>('private-message', 'action', coordinate);
    const absent = new NotFoundError('action', coordinate, { kt: 'draft', pk: 'private-key' });
    expect((await send(invalid)).status).toBe(400);
    expect((await send(absent)).status).toBe(404);
  });

  it('fails closed if application error mapping fails', async () => {
    const result = await send(new Error('private-message'), false, false, {
      customErrorMapper: () => { throw new Error('private-cause'); }
    });
    expect(result).toEqual({
      status: 500, body: { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal Server Error' } }
    });
  });

  it('delegates to next without writing again after headers were sent', async () => {
    const err = new ActionError(info('UNAUTHORIZED'));
    const { child } = routers(async () => { throw err; }, { logErrors: false });
    const next = vi.fn();
    const res = { headersSent: true, locals: { teamPk: '1', draftPk: '2' }, status: vi.fn() };
    await child['postItemAction']({ path: '/removeProduct' } as Request,
      res as Partial<Response> as Response, next);
    expect(next).toHaveBeenCalledExactlyOnceWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });
});
