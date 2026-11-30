import "server-only";
import { ZodError } from "zod";

// One error shape for every API: { error: string, fields?: Record<string, string> } (AGENTS.md rules).

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function apiError(status: number, message: string, fields?: Record<string, string>): never {
  throw new ApiError(status, message, fields);
}

export function json<T>(data: T, status = 200) {
  return Response.json(data, { status });
}

/** MySQL error codes we turn into friendly messages. */
export function mysqlErrorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Wraps a route handler: ApiError → its status, ZodError → 400 with field messages, anything else → 500. */
export function withErrors<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        return json(
          { error: error.message, ...(error.fields ? { fields: error.fields } : {}) },
          error.status,
        );
      }
      if (error instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of error.issues) {
          const key = issue.path.join(".") || "form";
          fields[key] ??= issue.message;
        }
        return json({ error: "Please check the highlighted fields.", fields }, 400);
      }
      console.error("Unhandled API error:", error);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

/** Parse a JSON body, turning malformed JSON into a 400. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    apiError(400, "Request body must be valid JSON.");
  }
}

/** Parse a numeric id from route params, 404 when it is not a positive integer. */
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) apiError(404, "Not found.");
  return id;
}

/**
 * Turn the two MySQL errors admins can trigger into clear 409 messages:
 * duplicate unique value (1062) and deleting a row other rows still use (1451).
 */
export function rethrowDbConflict(
  error: unknown,
  messages: { duplicate?: [field: string, text: string]; inUse?: string },
): never {
  const code = mysqlErrorCode(error);
  if (code === "ER_DUP_ENTRY" && messages.duplicate) {
    const [field, text] = messages.duplicate;
    apiError(409, text, { [field]: text });
  }
  if ((code === "ER_ROW_IS_REFERENCED_2" || code === "ER_ROW_IS_REFERENCED") && messages.inUse) {
    apiError(409, messages.inUse);
  }
  throw error;
}
