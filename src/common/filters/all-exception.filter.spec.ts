import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { AllExceptionsFilter, ErrorResponse } from './all-exception.filter';

type Reply = { body: ErrorResponse; status: number };

function buildHost(method: string, url: string): ArgumentsHost {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ method, url, headers: {} }),
      getResponse: () => ({}),
    }),
  } as unknown as ArgumentsHost;
}

function applyFilter(
  exception: unknown,
  method = 'GET',
  url = '/api/game/abc',
): Reply {
  const replies: Reply[] = [];

  const httpAdapterHost = {
    httpAdapter: {
      reply: (_response: unknown, body: ErrorResponse, status: number) => {
        replies.push({ body, status });
      },
    },
  } as unknown as HttpAdapterHost;

  new AllExceptionsFilter(httpAdapterHost).catch(
    exception,
    buildHost(method, url),
  );

  return replies[0];
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('wraps a plain message exception with a code derived from the status', () => {
    const { body, status } = applyFilter(
      new NotFoundException('Game not found'),
    );

    expect(status).toBe(404);
    expect(body).toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Game not found',
      path: '/api/game/abc',
    });
    expect(body.timestamp).toEqual(expect.any(String));
    expect(body).not.toHaveProperty('field');
    expect(body).not.toHaveProperty('errors');
  });

  it('preserves the domain code, field and details from the exception payload', () => {
    const { body, status } = applyFilter(
      new ConflictException({
        statusCode: 409,
        code: 'PLACEMENT_ALREADY_TAKEN',
        field: 'placement',
        message: 'This placement is already assigned in the tournament',
        details: { tournamentId: 't1', placement: 2 },
      }),
    );

    expect(status).toBe(409);
    expect(body).toMatchObject({
      statusCode: 409,
      code: 'PLACEMENT_ALREADY_TAKEN',
      message: 'This placement is already assigned in the tournament',
      field: 'placement',
      details: { tournamentId: 't1', placement: 2 },
      path: '/api/game/abc',
    });
    expect(body.timestamp).toEqual(expect.any(String));
  });

  it('normalizes validation pipe messages into a single message plus errors', () => {
    const { body, status } = applyFilter(
      new BadRequestException({
        statusCode: 400,
        message: ['limit must not be greater than 100'],
        error: 'Bad Request',
      }),
    );

    expect(status).toBe(400);
    expect(body.message).toBe('Validation failed');
    expect(body.errors).toEqual(['limit must not be greater than 100']);
    expect(body.code).toBe('BAD_REQUEST');
  });

  it('hides unexpected error details behind a generic 500', () => {
    const { body, status } = applyFilter(
      new Error('relation "tournament" does not exist'),
    );

    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL_SERVER_ERROR');
    expect(body.message).toBe('Internal server error');
    expect(JSON.stringify(body)).not.toContain('relation');
  });

  it('reports the request that failed', () => {
    const { body } = applyFilter(
      new NotFoundException('not here'),
      'DELETE',
      '/api/player/xyz?force=true',
    );

    expect(body.path).toBe('/api/player/xyz?force=true');
  });
});
