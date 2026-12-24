import { createCoordinate, createUpdateWrapper, DuplicateError, ValidationError } from '@fjell/core';
import type { Library } from '@fjell/lib';
import type { Item } from '@fjell/types';
import express from 'express';
import { once } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { CItemRouter, PItemRouter } from '../src/index.js';

vi.unmock('@fjell/lib');

type Player = Item<'player', 'team'>;
const body = (id: number, team: number): Player => ({
  key: { kt: 'player', pk: id, loc: [{ kt: 'team', lk: team }] },
  events: { created: { at: new Date(0) }, updated: { at: new Date(0) }, deleted: { at: null } }
});

async function put(path: string, item: Player) {
  const write = vi.fn(async () => item);
  const update = createUpdateWrapper<Player, 'player', 'team'>(createCoordinate(['player', 'team'], []), write);
  const teams = { options: {}, operations: {} } as Library<Item<'team'>, 'team'>;
  type Players = Library<Player, 'player', 'team'>;
  const players: { options: Partial<Players['options']>; operations: Pick<Players['operations'], 'update'> } =
    { options: {}, operations: { update } };
  const parent = new PItemRouter(teams, 'team');
  const child = new CItemRouter(players as Players, 'player', parent, { errorHandler: { logErrors: false } });
  parent.addChildRouter('players', child.getRouter());
  const app = express();
  app.use(express.json());
  app.use('/teams', parent.getRouter());
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('No listening address');
    const response = await fetch('http://127.0.0.1:' + addr.port + path, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(item)
    });
    return { status: response.status, json: await response.json(), write };
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

describe('HTTP route and JSON write identities', () => {
  it.each([[0, 7], [7, 0]])('updates player %i under team %i without changing the route key', async (id, owner) => {
    const { status, json, write } = await put('/teams/' + owner + '/players/' + id, body(id, owner));
    expect(status).toBe(200);
    expect(json).toMatchObject({ key: body(id, owner).key });
    expect(write).toHaveBeenCalledOnce();
    expect(write.mock.calls[0]).toMatchObject([
      { kt: 'player', pk: String(id), loc: [{ kt: 'team', lk: String(owner) }] },
      expect.objectContaining({ key: body(id, owner).key }), void 0
    ]);
  });

  it.each(['/teams/7/players/0', '/teams/0/players/7', '/teams/00/players/0'])(
    'rejects a conflicting path %s before invoking storage', async path => {
      const { status, json, write } = await put(path, body(0, 0));
      expect(write).not.toHaveBeenCalled();
      expect(status).toBe(400);
      expect(json).toEqual({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Bad Request' } });
    });
});

describe('typed failures during keyed creates', () => {
  it.each(['/teams', '/teams/0/players'])('maps identity errors safely at %s', async path => {
    const create = vi.fn()
      .mockRejectedValueOnce(new ValidationError('private validation detail'))
      .mockRejectedValueOnce(new Error('outer', {
        cause: new Error('operation failed', { cause: new DuplicateError('private duplicate detail', 0) })
      }));
    type Teams = Library<Item<'team'>, 'team'>;
    type Players = Library<Player, 'player', 'team'>;
    const teamOps: Pick<Teams['operations'], 'create'> = { create };
    const playerOps: Pick<Players['operations'], 'create'> = { create };
    const teams = { options: {}, operations: teamOps } as Teams;
    const players = { options: {}, operations: playerOps } as Players;
    const parent = new PItemRouter(teams, 'team');
    const child = new CItemRouter(players, 'player', parent);
    parent.addChildRouter('players', child.getRouter());
    const app = express();
    app.use(express.json());
    app.use('/teams', parent.getRouter());
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Missing address');
      for (const [status, code, message] of [[400, 'VALIDATION_ERROR', 'Bad Request'],
        [409, 'DUPLICATE_ERROR', 'Conflict']] as const) {
        const response = await fetch('http://127.0.0.1:' + address.port + path, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'private data', key: path === '/teams' ? { kt: 'team', pk: 0 } : body(0, 0).key })
        });
        expect(response.status).toBe(status);
        expect(await response.json()).toEqual({ success: false, error: { code, message } });
      }
      expect(create).toHaveBeenCalledTimes(2);
    } finally {
      server.closeAllConnections();
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
