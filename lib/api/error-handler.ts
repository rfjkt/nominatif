import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class ValidationError extends ApiError {
  constructor(details: Record<string, string>) {
    super(400, 'Validasi gagal', details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string) {
    super(404, `${resource} tidak ditemukan`);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthorized') {
    super(401, message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Akses ditolak') {
    super(403, message);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Data sudah ada') {
    super(409, message);
    this.name = 'ConflictError';
  }
}

/**
 * Format Zod error into field-specific error messages
 */
export function formatZodError(error: ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  
  error.errors.forEach((err) => {
    const path = err.path.join('.');
    details[path] = err.message;
  });
  
  return details;
}

/**
 * Standardized API error response
 */
export function handleApiError(error: unknown): NextResponse {
  console.error('[API_ERROR]', error);

  // Handle custom ApiError
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        details: error.details,
      },
      { status: error.status }
    );
  }

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    const details = formatZodError(error);
    return NextResponse.json(
      {
        success: false,
        error: 'Validasi gagal',
        details,
      },
      { status: 400 }
    );
  }

  // Handle MongoDB duplicate key error
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
    return NextResponse.json(
      {
        success: false,
        error: 'Data sudah ada (duplicate key)',
      },
      { status: 409 }
    );
  }

  // Handle generic errors
  const message = error instanceof Error ? error.message : 'Terjadi kesalahan';
  
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    { status: 500 }
  );
}

/**
 * Wrapper for async API handlers
 */
export function withErrorHandler<T extends (...args: any[]) => Promise<NextResponse>>(
  handler: T
): T {
  return (async (...args: any[]) => {
    try {
      return await handler(...args);
    } catch (error) {
      return handleApiError(error);
    }
  }) as T;
}
