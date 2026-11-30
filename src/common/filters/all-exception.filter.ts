import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Request } from 'express';

export type ErrorResponse = {
  statusCode: number;
  code: string;
  message: string;
  errors?: string[];
  field?: string;
  details?: unknown;
  path: string;
  timestamp: string;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const body = this.toErrorResponse(exception, status, request);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status} ${body.code}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.debug(
        `${request.method} ${request.url} -> ${status} ${body.code}`,
      );
    }

    httpAdapter.reply(ctx.getResponse(), body, status);
  }

  private toErrorResponse(
    exception: unknown,
    status: number,
    request: Request,
  ): ErrorResponse {
    const base = {
      statusCode: status,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    // Error inesperado: nunca filtramos el mensaje real al cliente.
    if (!(exception instanceof HttpException)) {
      return {
        ...base,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      };
    }

    const payload = exception.getResponse();
    const raw = typeof payload === 'string' ? { message: payload } : payload;

    const { message, code, field, details } = raw as {
      message?: string | string[];
      code?: string;
      field?: string;
      details?: unknown;
    };

    const messageIsList = Array.isArray(message);

    return {
      ...base,
      code: code ?? this.codeFromStatus(status),
      message: messageIsList
        ? 'Validation failed'
        : (message ?? exception.message),
      ...(messageIsList && { errors: message }),
      ...(field !== undefined && { field }),
      ...(details !== undefined && { details }),
    };
  }

  private codeFromStatus(status: number): string {
    return HttpStatus[status] ?? 'HTTP_ERROR';
  }
}
