import { strings } from "../strings";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fields: string[];

  constructor(
    message: string = strings.unexpectedError,
    options: {
      code?: string;
      status?: number;
      fields?: string[];
      cause?: unknown;
    } = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "ApiError";
    this.code = options.code ?? "REQUEST_FAILED";
    this.status = options.status ?? 0;
    this.fields = options.fields ?? [];
  }
}
