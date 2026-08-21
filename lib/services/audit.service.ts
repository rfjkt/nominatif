import AuditLog from '@/lib/models/AuditLog';
import dbConnect from '@/lib/mongodb';

interface AuditLogParams {
  actor_id: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  req?: Request;
}

// Simple in-memory circuit breaker to prevent log flooding
let failureCount = 0;
let lastFailureTime = 0;
const FAILURE_THRESHOLD = 5;
const FAILURE_WINDOW_MS = 60000; // 1 minute

function isCircuitOpen(): boolean {
  const now = Date.now();
  if (now - lastFailureTime > FAILURE_WINDOW_MS) {
    failureCount = 0;
    return false;
  }
  return failureCount >= FAILURE_THRESHOLD;
}

function recordFailure(): void {
  failureCount++;
  lastFailureTime = Date.now();
}

/**
 * Sanitize error to prevent sensitive data exposure
 */
function sanitizeError(error: unknown): string {
  if (error instanceof Error) {
    // Remove potential connection strings or credentials from error message
    return error.message.replace(/(mongodb:\/\/[^\s]+)/gi, '[REDACTED_URI]');
  }
  return String(error);
}

export async function logAudit({
  actor_id,
  action,
  entityType,
  entityId,
  oldValue,
  newValue,
  req,
}: AuditLogParams): Promise<void> {
  // Circuit breaker check
  if (isCircuitOpen()) {
    console.warn('[AUDIT] Circuit breaker open - skipping audit log to prevent system overload');
    return;
  }

  try {
    await dbConnect();

    let ipAddress = '';
    let userAgent = '';

    if (req) {
      // Sanitize IP - only take first IP if multiple
      const forwarded = req.headers.get('x-forwarded-for');
      ipAddress = forwarded?.split(',')[0]?.trim() ||
                  req.headers.get('x-real-ip') ||
                  '';
      userAgent = req.headers.get('user-agent') || '';
    }

    await AuditLog.create({
      actor_id,
      action,
      entityType,
      entityId,
      oldValue,
      newValue,
      ipAddress: ipAddress.substring(0, 45), // Limit length
      userAgent: userAgent.substring(0, 255), // Limit length
    });

    // Reset failure count on success
    failureCount = 0;
  } catch (error) {
    recordFailure();

    const errorMessage = sanitizeError(error);
    const timestamp = new Date().toISOString();

    // Structured logging for monitoring/alerting
    console.error(JSON.stringify({
      level: 'ERROR',
      timestamp,
      service: 'audit',
      event: 'AUDIT_LOG_FAILED',
      actor_id,
      action,
      entityType,
      entityId,
      error: errorMessage,
      failureCount,
      circuitOpen: isCircuitOpen(),
    }));

    // Fallback: Log critical actions to console even if DB fails
    if (['LOGIN_SUCCESS', 'PASSWORD_CHANGE', 'ACCOUNT_LOCKED'].includes(action)) {
      console.warn(`[AUDIT_FALLBACK] ${timestamp} | ${action} | User: ${actor_id} | Entity: ${entityId || entityType}`);
    }

    // Intentionally don't throw to prevent blocking main business logic
  }
}
