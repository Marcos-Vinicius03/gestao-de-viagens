import { describe, expect, it, jest } from '@jest/globals';
import { ArgumentsHost, BadRequestException, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function setup() {
  const reply = jest.fn();
  const adapterHost = {
    httpAdapter: { reply, getRequestUrl: () => '/api/teste' },
  } as unknown as HttpAdapterHost;
  const host = {
    switchToHttp: () => ({ getResponse: () => ({}), getRequest: () => ({}) }),
  } as unknown as ArgumentsHost;
  return { filter: new AllExceptionsFilter(adapterHost), host, reply };
}

describe('AllExceptionsFilter', () => {
  it('mantém status e mensagem de HttpException', () => {
    const { filter, host, reply } = setup();
    filter.catch(new BadRequestException(['campo inválido']), host);

    const [, body, status] = reply.mock.calls[0] as [unknown, Record<string, unknown>, number];
    expect(status).toBe(400);
    expect(body).toMatchObject({
      statusCode: 400,
      message: ['campo inválido'],
      path: '/api/teste',
    });
  });

  it('responde 500 genérico sem vazar a mensagem do erro', () => {
    const { filter, host, reply } = setup();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    filter.catch(new Error('senha do banco: segredo'), host);

    const [, body, status] = reply.mock.calls[0] as [unknown, Record<string, unknown>, number];
    expect(status).toBe(500);
    expect(body.message).toBe('Erro interno do servidor');
    expect(JSON.stringify(body)).not.toContain('segredo');
  });
});
