import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { STATUS_CODES } from 'http';
import type { Request, Response } from 'express';

/** RFC 7807 Problem Details with correlation id; never leaks internal exception details. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request & { id?: string | number }>();
    const correlationId = String(req.id ?? res.getHeader('x-correlation-id') ?? '');

    let status = 500;
    let detail = 'An unexpected error occurred.';
    let errors: string[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
      if (Array.isArray(message)) {
        detail = 'One or more validation errors occurred.';
        errors = message;
      } else {
        detail = message;
      }
    } else {
      this.logger.error({ err: exception, correlationId }, 'Unhandled exception');
    }

    res
      .status(status)
      .type('application/problem+json')
      .json({
        type: 'about:blank',
        title: STATUS_CODES[status] ?? 'Error',
        status,
        detail,
        instance: req.originalUrl,
        correlationId,
        ...(errors ? { errors } : {}),
      });
  }
}
