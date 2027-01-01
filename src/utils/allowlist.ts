export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export interface AllowlistRow {
  email?: string | null;
}

export interface AllowlistErrorLike {
  message?: string;
  code?: string;
  status?: number;
  details?: string | null;
  hint?: string | null;
}

export type AllowlistCheckResult =
  | { status: 'allowed'; normalizedEmail: string }
  | { status: 'not-invited'; normalizedEmail: string }
  | { status: 'error'; normalizedEmail: string; error: AllowlistErrorLike };

/**
 * Evaluates an `allowed_emails` query response using normalized (trimmed, lowercase)
 * email comparison. Never classifies a query error or missing email claim as "not invited".
 */
export function evaluateAllowlistCheck(input: {
  userEmail: string | null | undefined;
  rows: AllowlistRow[] | null | undefined;
  error: AllowlistErrorLike | null | undefined;
}): AllowlistCheckResult {
  const normalizedEmail = normalizeEmail(input.userEmail);

  if (input.error) {
    return {
      status: 'error',
      normalizedEmail,
      error: input.error,
    };
  }

  if (!normalizedEmail) {
    return {
      status: 'error',
      normalizedEmail,
      error: { message: 'Signed-in account did not include an email address.' },
    };
  }

  if (!Array.isArray(input.rows)) {
    return {
      status: 'error',
      normalizedEmail,
      error: { message: 'Allowlist query returned an unexpected response.' },
    };
  }

  const matched = input.rows.some(
    (row) => normalizeEmail(row?.email) === normalizedEmail
  );

  return matched
    ? { status: 'allowed', normalizedEmail }
    : { status: 'not-invited', normalizedEmail };
}
