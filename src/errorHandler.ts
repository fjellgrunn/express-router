import { NextFunction, Request, Response } from 'express';
import { ErrorInfo, isActionError } from '@fjell/core';
import { NotFoundError, ValidationError } from '@fjell/lib';
import LibLogger from './logger.js';

const logger = LibLogger.get('express-router', 'errorHandler');

const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'x-auth-token',
  'proxy-authorization',
]);

const SENSITIVE_PARAM_KEYS = new Set([
  'password',
  'passwd',
  'secret',
  'token',
  'access_token',
  'refresh_token',
  'api_key',
  'apikey',
  'authorization',
  'cookie',
]);

export interface ErrorHandlerOptions {
  includeStackTrace?: boolean;
  logErrors?: boolean;
  /** When true, include request body in error logs (default: false). */
  logRequestBody?: boolean;
  /** When true, include raw (unredacted) headers in error logs (default: false). */
  logRawHeaders?: boolean;
  customErrorMapper?: (error: any) => ErrorInfo | null;
}

function redactHeaders(headers: Request['headers']): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(headers || {})) {
    if (SENSITIVE_HEADER_NAMES.has(key.toLowerCase())) {
      redacted[key] = '[REDACTED]';
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

function redactParams(params: unknown): unknown {
  if (params == null || typeof params !== 'object' || Array.isArray(params)) {
    return params;
  }
  const redacted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (SENSITIVE_PARAM_KEYS.has(key.toLowerCase())) {
      redacted[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      redacted[key] = redactParams(value);
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}

// npm may install a different copy of Core under the application and under
// this router. Read only a candidate status code from its ActionError shape.
// Never serialize a foreign object, call its toJSON, or use its message.
function foreignActionCode(error: unknown): string | undefined {
  if (!(error instanceof Error) || (error.name !== 'ActionError' && error.name !== 'NotFoundError') ||
    !('toJSON' in error) || typeof error.toJSON !== 'function' || !('errorInfo' in error)) return;
  const info = error.errorInfo;
  if (!info || typeof info !== 'object' || !('code' in info) || typeof info.code !== 'string' ||
    !('context' in info) || !info.context || typeof info.context !== 'object' ||
    !('itemType' in info.context) || typeof info.context.itemType !== 'string' ||
    !('operation' in info) || !info.operation || typeof info.operation !== 'object' ||
    !('type' in info.operation) || typeof info.operation.type !== 'string') return;
  return info.code;
}

// Library and Core create wrappers preserve the original exception as cause.
// Only map the two typed identity failures. Other create errors keep their
// existing contract, including application-specific validation handlers.
export function createIdentityError(error: unknown): Error | undefined {
  const seen = new Set<Error>();
  while (error instanceof Error && !seen.has(error)) {
    seen.add(error);
    const code = isActionError(error) ? error.errorInfo.code : foreignActionCode(error);
    if (code === 'VALIDATION_ERROR' || code === 'DUPLICATE_ERROR') return error;
    error = error.cause;
  }
}

export class FjellErrorHandler {
  constructor(private options: ErrorHandlerOptions = {}) {
    this.options = {
      includeStackTrace: process.env.NODE_ENV === 'development',
      logErrors: true,
      logRequestBody: false,
      logRawHeaders: false,
      ...options
    };
  }

  /**
   * Get appropriate HTTP status code for error
   */
  private getHttpStatusForError(code: string): number {
    const statusMap: Record<string, number> = {
      'VALIDATION_ERROR': 400,
      'NOT_FOUND': 404,
      'PERMISSION_ERROR': 403,
      'PERMISSION_DENIED': 403,
      'UNAUTHORIZED': 401,
      'BUSINESS_LOGIC_ERROR': 422,
      'ACTION_NOT_FOUND': 404,
      'DUPLICATE_ERROR': 409,
      'RATE_LIMIT_EXCEEDED': 429,
      'INTERNAL_ERROR': 500,
    };

    return Object.hasOwn(statusMap, code) ? statusMap[code] : 500;
  }

  private getSafeOperationParams(req: Request): Record<string, unknown> {
    return redactParams({
      ...req.query,
      ...req.params,
      ...(this.options.logRequestBody ? req.body : {}),
    }) as Record<string, unknown>;
  }

  /**
   * Convert generic errors to ErrorInfo structure
   */
  private convertToErrorInfo(error: any, req: Request): ErrorInfo {
    // Check if custom mapper can handle this error
    if (this.options.customErrorMapper) {
      const mapped = this.options.customErrorMapper(error);
      if (mapped) {
        return this.enhanceErrorInfo(mapped, req);
      }
    }

    // Handle common HTTP errors
    if (error.status || error.statusCode) {
      const status = error.status || error.statusCode;
      const technical: ErrorInfo['technical'] = {
        timestamp: new Date().toISOString(),
        requestId: this.getRequestId(req)
      };
      
      if (this.options.includeStackTrace && error.stack) {
        technical.stackTrace = error.stack;
      }

      return {
        code: this.getErrorCodeForStatus(status),
        message: error.message || this.getDefaultMessageForStatus(status),
        operation: {
          type: this.getOperationTypeFromRequest(req),
          name: req.path,
          params: this.getSafeOperationParams(req)
        },
        context: {
          itemType: this.extractItemType(req.path)
        },
        technical
      };
    }

    // Default error structure
    const technical: ErrorInfo['technical'] = {
      timestamp: new Date().toISOString(),
      requestId: this.getRequestId(req)
    };
    
    if (this.options.includeStackTrace && error.stack) {
      technical.stackTrace = error.stack;
    }
    
    if (error.cause) {
      technical.cause = error.cause;
    }

    return {
      code: 'INTERNAL_ERROR',
      message: error.message || 'An unexpected error occurred',
      operation: {
        type: this.getOperationTypeFromRequest(req),
        name: req.path,
        params: this.getSafeOperationParams(req)
      },
      context: {
        itemType: this.extractItemType(req.path)
      },
      technical
    };
  }

  /**
   * Enhance error info with request context
   */
  private enhanceErrorInfo(errorInfo: ErrorInfo, req: Request): ErrorInfo {
    const technical: ErrorInfo['technical'] = {
      timestamp: errorInfo.technical?.timestamp || new Date().toISOString(),
      requestId: this.getRequestId(req)
    };

    if (this.options.includeStackTrace && errorInfo.technical?.stackTrace) {
      technical.stackTrace = errorInfo.technical.stackTrace;
    }

    if (errorInfo.technical?.cause) {
      technical.cause = errorInfo.technical.cause;
    }

    return {
      ...errorInfo,
      technical
    };
  }

  /**
   * Extract operation type from request
   */
  private getOperationTypeFromRequest(req: Request): ErrorInfo['operation']['type'] {
    const path = req.path.toLowerCase();
    const method = req.method.toLowerCase();

    // Pattern matching for operation types
    if (path.includes('/action/')) return 'action';
    if (path.includes('/allaction/')) return 'allAction';
    if (path.includes('/facet/')) return 'facet';
    if (path.includes('/allfacet/')) return 'allFacet';
    if (path.includes('/find/')) return method === 'get' ? 'findOne' : 'find';
    if (path.includes('/upsert')) return 'upsert';
    
    // Method-based detection
    switch (method) {
      case 'get':
        return path.match(/\/\d+$/) ? 'get' : 'all';
      case 'post':
        return 'create';
      case 'put':
      case 'patch':
        return 'update';
      case 'delete':
        return 'remove';
      default:
        return 'get';
    }
  }

  /**
   * Extract item type from path
   */
  private extractItemType(path: string): string {
    const segments = path.split('/').filter(s => s && !s.match(/^\d+$/));
    return segments[segments.length - 1] || 'unknown';
  }

  /**
   * Get request ID from headers or generate one
   */
  private getRequestId(req: Request): string {
    return (req.headers['x-request-id'] ||
            req.headers['x-trace-id'] ||
            `req-${Date.now()}`) as string;
  }

  /**
   * Get error code for HTTP status
   */
  private getErrorCodeForStatus(status: number): string {
    const codeMap: Record<number, string> = {
      400: 'VALIDATION_ERROR',
      401: 'UNAUTHORIZED',
      403: 'PERMISSION_ERROR',
      404: 'NOT_FOUND',
      409: 'DUPLICATE_ERROR',
      422: 'BUSINESS_LOGIC_ERROR',
      429: 'RATE_LIMIT_EXCEEDED',
      500: 'INTERNAL_ERROR',
    };
    return codeMap[status] || 'INTERNAL_ERROR';
  }

  /**
   * Get default message for HTTP status
   */
  private getDefaultMessageForStatus(status: number): string {
    const messageMap: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      409: 'Conflict',
      422: 'Unprocessable Entity',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
    };
    return messageMap[status] || 'Error';
  }

  private getItemErrorCode(error: unknown): string {
    if (isActionError(error)) return error.errorInfo.code;
    const mapped = this.options.customErrorMapper?.(error);
    if (mapped) return mapped.code;
    if (error instanceof NotFoundError) return 'NOT_FOUND';
    if (error instanceof ValidationError) return 'VALIDATION_ERROR';
    if (error && typeof error === 'object') {
      const status = 'status' in error ? error.status : 'statusCode' in error ? error.statusCode : null;
      if (typeof status === 'number') return this.getErrorCodeForStatus(status);
    }
    return 'INTERNAL_ERROR';
  }

  // Item errors can contain private operation parameters, item keys and causes.
  // Only codes from the HTTP mapping and predefined public messages cross the boundary.
  private sendItemError(error: unknown, res: Response, foreignCode?: string): void {
    let code = 'INTERNAL_ERROR';
    try {
      const candidate = foreignCode ?? this.getItemErrorCode(error);
      if (typeof candidate === 'string' && this.getHttpStatusForError(candidate) !== 500) code = candidate;
    } catch {
      // A broken application mapper must not expose the original exception.
    }
    const status = this.getHttpStatusForError(code);
    if (this.options.logErrors) logger.error('Item operation failed', { code, status });
    res.status(status).json({
      success: false,
      error: { code, message: this.getDefaultMessageForStatus(status) }
    });
  }

  /**
   * Express error handler middleware
   */
  handle = (
    err: any, req: Request, res: Response, next: NextFunction, operation: 'itemAction' | 'itemUpdate' | 'itemCreate' | null = null
  ): void => {
    if (res.headersSent) {
      return next(err);
    }

    let foreignCode: string | undefined;
    try {
      if (!isActionError(err)) foreignCode = foreignActionCode(err);
    } catch {
      // An unreadable exception must not trigger a second failure while mapping it.
      foreignCode = 'INTERNAL_ERROR';
    }
    if (operation !== null || foreignCode !== void 0) {
      return this.sendItemError(err, res, foreignCode);
    }

    let errorInfo: ErrorInfo;
    let statusCode: number;

    if (isActionError(err)) {
      // This is already a structured Fjell error
      errorInfo = this.enhanceErrorInfo(err.errorInfo, req);
      statusCode = this.getHttpStatusForError(errorInfo.code);
    } else {
      // Convert to ErrorInfo structure
      errorInfo = this.convertToErrorInfo(err, req);
      statusCode = this.getHttpStatusForError(errorInfo.code);
    }

    // Log the error if configured - structured for agentic debugging
    if (this.options.logErrors) {
      const requestLog: Record<string, unknown> = {
        method: req.method,
        path: req.path,
        headers: this.options.logRawHeaders ? req.headers : redactHeaders(req.headers),
        query: redactParams(req.query),
        params: redactParams(req.params),
      };
      if (this.options.logRequestBody) {
        requestLog.body = redactParams(req.body);
      }

      logger.error('HTTP request error', {
        component: 'FjellErrorHandler',
        operation: 'handle',
        endpoint: req.path,
        method: req.method,
        statusCode,
        errorCode: errorInfo.code,
        errorMessage: errorInfo.message,
        operationType: errorInfo.operation?.type,
        operationName: errorInfo.operation?.name,
        itemType: errorInfo.context?.itemType,
        requestId: this.getRequestId(req),
        validOptions: errorInfo.details?.validOptions,
        suggestedAction: errorInfo.details?.suggestedAction,
        retryable: errorInfo.details?.retryable,
        request: requestLog,
        suggestion: errorInfo.details?.suggestedAction || 'Check request parameters, authentication, and data validation',
        errorInfo
      });
    }

    // Send structured error response
    res.status(statusCode).json({
      success: false,
      error: errorInfo
    });
  };
}

/**
 * Export convenience function
 */
export function createErrorHandler(options?: ErrorHandlerOptions) {
  const handler = new FjellErrorHandler(options);
  return handler.handle;
}
