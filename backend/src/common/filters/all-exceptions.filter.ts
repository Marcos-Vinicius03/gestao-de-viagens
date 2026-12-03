import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

/** Padroniza o corpo das respostas de erro e evita vazar detalhes internos em erros 500. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: object = { message: 'Erro interno do servidor' };

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const response = exception.getResponse();
      body = typeof response === 'string' ? { message: response } : response;
    } else {
      this.logger.error(exception);
    }

    httpAdapter.reply(
      ctx.getResponse(),
      {
        ...body,
        statusCode,
        path: httpAdapter.getRequestUrl(ctx.getRequest()) as string, // tipado como any no Nest
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
  }
}
