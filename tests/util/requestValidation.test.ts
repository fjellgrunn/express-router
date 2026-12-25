import { describe, expect, it } from 'vitest';
import {
  validateFacetOrActionKey, validateFinderName, validateOneParam, validateRequestBody,
} from '../../src/util/requestValidation';

describe('list and lookup query parameters', () => {
  it.each([undefined, null, ''])('allows an omitted option (%s)', value => {
    expect(validateFinderName(value)).toBeNull();
    expect(validateOneParam(value)).toBeNull();
  });

  it('allows a named finder and both explicit boolean spellings', () => {
    expect(validateFinderName('roster_2026-q1')).toBeNull();
    expect(validateOneParam('false')).toBeNull();
    expect(validateOneParam('true')).toBeNull();
  });

  it('rejects repeated options, blank names and invalid characters', () => {
    expect(validateFinderName(['first', 'second'])).toEqual({
      field: 'finder', error: 'Invalid finder: expected a string',
    });
    expect(validateFinderName('  ')).toEqual({
      field: 'finder', error: 'Invalid finder: must not be empty',
    });
    expect(validateFinderName('team/players')).toEqual({
      field: 'finder', error: 'Invalid finder: only alphanumeric, hyphen, and underscore characters are allowed',
    });
    expect(validateOneParam(['true', 'false'])).toEqual({
      field: 'one', error: 'Invalid one: expected a string value',
    });
    expect(validateOneParam('0')).toEqual({
      field: 'one', error: 'Invalid one: must be "true" or "false"',
    });
  });
});

describe('action and facet inputs', () => {
  it('distinguishes an absent path segment from a valid name', () => {
    expect(validateFacetOrActionKey('')).toEqual({ field: 'path', error: 'Missing facet or action key in path' });
    expect(validateFacetOrActionKey('   ')).toEqual({ field: 'path', error: 'Missing facet or action key in path' });
    expect(validateFacetOrActionKey('score')).toBeNull();
  });

  it('distinguishes an absent body from a non-object body', () => {
    for (const value of [null, undefined]) {
      expect(validateRequestBody(value)).toEqual({ field: 'body', error: 'Request body is required' });
    }
    for (const value of [false, 0, '', [{ player: 0 }]]) {
      expect(validateRequestBody(value)).toEqual({ field: 'body', error: 'Request body must be a JSON object' });
    }
  });

  it('preserves zero identifiers and scores in a valid object', () => {
    const body = Object.freeze({ player: 0, score: 0 });
    expect(validateRequestBody(body)).toBeNull();
    expect(body).toEqual({ player: 0, score: 0 });
  });
});
