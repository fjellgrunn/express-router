import {
  AllOptions, ComKey, FindOperationResult, FindOptions, Item, ItemQuery, LocKey, LocKeyArray, PriKey, QueryParams
} from "@fjell/types";
import { paramsToQuery } from "@fjell/core";
import { validatePK } from "@fjell/validation";
import { Library, NotFoundError } from "@fjell/lib";
import { NextFunction, Request, Response } from "express";
import { createIdentityError } from "./errorHandler.js";
import { ItemRouter, ItemRouterOptions } from "./ItemRouter.js";

/**
 * Extract serializable error details from Error objects
 *
 * Error objects have non-enumerable properties that don't serialize to JSON.
 * This function explicitly extracts all meaningful details into a plain object.
 */
function extractErrorDetails(error: any): Record<string, any> {
  if (!error) {
    return { type: 'unknown_error' };
  }

  const details: Record<string, any> = {};

  // Standard JavaScript Error properties
  if (typeof error.message === 'string') {
    details.message = error.message;
  }
  if (typeof error.name === 'string') {
    details.name = error.name;
  }
  if (typeof error.code === 'string' || typeof error.code === 'number') {
    details.code = error.code;
  }
  if (typeof error.stack === 'string') {
    details.stack = error.stack;
  }

  // Database-specific error properties (PostgreSQL/Sequelize)
  if (typeof error.constraint === 'string') {
    details.constraint = error.constraint;
  }
  if (typeof error.detail === 'string') {
    details.detail = error.detail;
  }
  if (typeof error.table === 'string') {
    details.table = error.table;
  }
  if (typeof error.column === 'string') {
    details.column = error.column;
  }

  // Sequelize validation errors
  if (error.errors && Array.isArray(error.errors)) {
    details.validationErrors = error.errors.map((e: any) => {
      const errorDetail: any = {
        message: e.message,
        type: e.type,
        path: e.path
      };
      if (e.value !== null && e.value !== void 0) {
        errorDetail.value = String(e.value).substring(0, 100);
      }
      return errorDetail;
    });
  }

  // HTTP status
  if (typeof error.status === 'number') {
    details.status = error.status;
  }
  if (typeof error.statusCode === 'number') {
    details.statusCode = error.statusCode;
  }

  return details;
}

interface ParsedQuery {
  [key: string]: undefined | string | string[] | ParsedQuery | ParsedQuery[];
}

export class CItemRouter<
  T extends Item<S, L1, L2, L3, L4, L5>,
  S extends string,
  L1 extends string,
  L2 extends string = never,
  L3 extends string = never,
  L4 extends string = never,
  L5 extends string = never
> extends ItemRouter<S, L1, L2, L3, L4, L5> {

  constructor(
    lib: Library<T, S, L1, L2, L3, L4, L5>,
    type: S,
    parentRoute: ItemRouter<L1, L2, L3, L4, L5, never>,
    options: ItemRouterOptions<S, L1, L2, L3, L4, L5> = {},
  ) {
    super(lib as any, type, options, parentRoute);
  }

  public hasParent(): boolean {
    return !!this.parentRoute;
  }

  public getIk(res: Response): ComKey<S, L1, L2, L3, L4, L5> {
    const pri = this.getPk(res) as PriKey<S>;
    const loc = this.getLocations(res) as LocKeyArray<L1, L2, L3, L4, L5>;
    return { kt: pri.kt, pk: pri.pk, loc }
  }

  public getLKA(res: Response): LocKeyArray<S, L1, L2, L3, L4> {
    /**
     * A location key array is passed to a child router to provide contextfor the items it will
     * be working with.  It is always a concatenation of "My LKA" + "Parent LKA" which will
     * bubble all the way up to the root Primary.
     */
    let lka: LocKey<S | L1 | L2 | L3 | L4>[] = [this.getLk(res)];
    lka = lka.concat(this.parentRoute!.getLKA(res) as LocKey<S | L1 | L2 | L3 | L4>[]);
    return lka as LocKeyArray<S, L1, L2, L3, L4>;
  }

  public getLocations(res: Response): LocKeyArray<L1, L2, L3, L4, L5> {
    return this.parentRoute!.getLKA(res) as LocKeyArray<L1, L2, L3, L4, L5>;
  }

  public createItem = async (req: Request, res: Response, next?: NextFunction) => {
    const libOperations = this.lib.operations;
    this.logger.default('Creating Item', { itemType: this.getPkType() });

    try {
      const itemToCreate = this.convertDates(req.body as Item<S, L1, L2, L3, L4, L5>);
      let item = validatePK(await libOperations.create(
        itemToCreate, { locations: this.getLocations(res) }), this.getPkType()) as Item<S, L1, L2, L3, L4, L5>;
      item = await this.postCreateItem(item);
      this.logger.default('Created Item %j', item);
      res.status(201).json(item);
    } catch (error: any) {
      const identityError = createIdentityError(error);
      if (identityError) {
        return this.errorHandler(identityError, req, res, next ?? (err => { throw err; }), 'itemCreate');
      }

      // Log structured error details for agentic debugging
      this.logger.error('Error in createItem endpoint', {
        component: 'CItemRouter',
        operation: 'createItem',
        endpoint: req.path,
        method: req.method,
        itemType: this.getPkType(),
        requestBody: JSON.stringify(req.body),
        locations: JSON.stringify(this.getLocations(res)),
        errorType: error?.constructor?.name || typeof error,
        errorName: error?.name,
        errorMessage: error?.message,
        errorCode: error?.errorInfo?.code || error?.code,
        validationErrors: error?.errorInfo?.details?.fieldErrors,
        suggestion: 'Check request body validation, required fields, parent locations, unique constraints, and data types',
        stack: error?.stack
      });

      // Check for validation errors
      if (error.name === 'CreateValidationError' || error.name === 'ValidationError' ||
          error.name === 'SequelizeValidationError' ||
          (error.message && (error.message.includes('validation') ||
           error.message.includes('required') ||
           error.message.includes('cannot be null') ||
           error.message.includes('notNull Violation')))) {
        res.status(400).json({
          message: "Validation Error",
          details: error?.errorInfo?.details?.fieldErrors || error?.message
        });
      } else {
        res.status(500).json({
          message: "General Error",
          error: error?.message
        });
      }
    }
  };

  protected findItems = async (req: Request, res: Response) => {
    const libOperations = this.lib.operations;
    const query: ParsedQuery = req.query as unknown as ParsedQuery;
    const finder = query['finder'] as string;
    const finderParams = query['finderParams'] as string;
    const one = query['one'] as string;

    try {
      const parsePaginationParam = (value: unknown): number | undefined => {
        if (typeof value !== 'string' || value.trim().length === 0) {
          return void 0;
        }
        const parsed = parseInt(value, 10);
        if (Number.isNaN(parsed) || parsed < 0) {
          return void 0;
        }
        return parsed;
      };

      if (finder) {
        // If finder is defined?  Call a finder.
        this.logger.default('Finding Items with Finder', { finder, finderParams, one });

        let parsedParams: any;
        try {
          parsedParams = finderParams ? JSON.parse(finderParams) : {};
        } catch (parseError: any) {
          res.status(400).json({
            error: 'Invalid JSON in finderParams',
            message: parseError.message
          });
          return;
        }

        // Parse pagination options from query parameters
        const findOptions: FindOptions | undefined =
          (req.query.limit || req.query.offset) ? {
            ...(parsePaginationParam(req.query.limit) !== void 0 && { limit: parsePaginationParam(req.query.limit) }),
            ...(parsePaginationParam(req.query.offset) !== void 0 && { offset: parsePaginationParam(req.query.offset) }),
          } : (void 0);

        const locations = this.getLocations(res);

        if (one === 'true') {
          const item = await (this.lib as any).findOne(finder, parsedParams, locations);
          // Wrap findOne result in FindOperationResult format
          const validatedItem = item ? (validatePK(item, this.getPkType()) as Item<S, L1, L2, L3, L4, L5>) : null;
          const result: FindOperationResult<Item<S, L1, L2, L3, L4, L5>> = {
            items: validatedItem ? [validatedItem] : [],
            metadata: {
              total: validatedItem ? 1 : 0,
              returned: validatedItem ? 1 : 0,
              offset: 0,
              hasMore: false
            }
          };
          res.json(result);
        } else {
          // Call find() with pagination options - it returns FindOperationResult
          const result = await libOperations.find(finder, parsedParams, locations, findOptions);

          // Validate items - validatePK can handle arrays
          const validatedItems = validatePK(result.items, this.getPkType()) as Item<S, L1, L2, L3, L4, L5>[];

          res.json({
            items: validatedItems,
            metadata: result.metadata
          });
        }
      } else {
        // TODO: This is once of the more important places to perform some validaation and feedback
        const itemQuery: ItemQuery = paramsToQuery(req.query as QueryParams);
        const locations = this.getLocations(res);
        this.logger.debug('Finding Items with Query: %j', itemQuery);
        this.logger.debug('Location keys being passed: %j', locations);

        // Parse pagination options from query params
        const allOptions: AllOptions = {};
        const parsedLimit = parsePaginationParam(req.query.limit);
        if (parsedLimit !== void 0) {
          allOptions.limit = parsedLimit;
        }
        const parsedOffset = parsePaginationParam(req.query.offset);
        if (parsedOffset !== void 0) {
          allOptions.offset = parsedOffset;
        }

        // libOperations.all() now returns AllOperationResult<V>
        const result = await libOperations.all(itemQuery, locations, allOptions);
        this.logger.debug('Found %d Items with Query', result.items.length);

        // Validate PKs on returned items
        const validatedItems = result.items.map((item: Item<S, L1, L2, L3, L4, L5>) => validatePK(item, this.getPkType()));

        // Return full AllOperationResult structure with validated items
        res.json({
          items: validatedItems,
          metadata: result.metadata
        });
      }
    } catch (error: any) {
      this.logger.error('Error in findItems', extractErrorDetails(error));
      if (error instanceof NotFoundError || error?.name === 'NotFoundError') {
        res.status(404).json({ error: error.message || 'Parent item not found' });
      } else {
        res.status(500).json({ error: error.message || 'Internal server error' });
      }
    }
  };

}
