import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';

@Catch()
export class MaskedExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(MaskedExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<FastifyReply>();

    if (exception instanceof HttpException) {
      void response.code(exception.getStatus()).send(exception.getResponse());
      return;
    }

    this.logger.error(
      exception instanceof Error
        ? `${exception.message}\n${exception.stack ?? ''}`
        : String(exception),
    );
    void response.code(HttpStatus.INTERNAL_SERVER_ERROR).send({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong',
    });
  }
}
