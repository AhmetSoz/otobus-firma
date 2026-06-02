import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ProblemDetails } from '@otobus/types';

/** Tüm hataları RFC 7807 (application/problem+json) formatına çevirir (PLAN §16). */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let title = 'Sunucu hatası';
    if (isHttp) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        title = body;
      } else if (body && typeof body === 'object' && 'message' in body) {
        const msg = (body as { message: unknown }).message;
        title = Array.isArray(msg) ? msg.join(', ') : String(msg);
      } else {
        title = exception.message;
      }
    } else {
      this.logger.error(exception);
    }

    const problem: ProblemDetails = {
      type: `/errors/${status}`,
      title,
      status,
      instance: req.url,
    };

    res.status(status).type('application/problem+json').json(problem);
  }
}
