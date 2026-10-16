import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { AppModule } from '../src/app.module';
import { appOptions, configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

const HOST = '127.0.0.1';
const INVALID_JSON_MESSAGE = 'O corpo da requisição não é um JSON válido.';
const UNREADABLE_JSON_BODIES = ['{"a":', '10'];
const PLAYER_ID = 7;

const freePlayer = {
  id: PLAYER_ID,
  name: 'Livre da Silva',
  position: 'ATA',
  agility: 70,
  age: 22,
  condition: 'APTO',
  baseValue: new Prisma.Decimal('100.00'),
  clubId: null,
  club: null,
  pace: 70,
  shooting: 70,
  passing: 70,
  dribbling: 70,
  defending: 40,
  physical: 60,
  potential: 75,
  deletedAt: null,
};

const prisma = {
  player: {
    findFirst: () => Promise.resolve(freePlayer),
    update: () => Promise.resolve(freePlayer),
  },
  $queryRaw: () => Promise.resolve([]),
  $transaction: (work: (tx: unknown) => Promise<unknown>) => work(prisma),
};

interface RawResponse {
  status: number;
  text: string;
}

// O superagent não envia corpo no HEAD; o http do Node envia em qualquer método.
function send(
  port: number,
  method: string,
  path: string,
  body?: string,
): Promise<RawResponse> {
  const headers =
    body === undefined
      ? {}
      : {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        };
  return new Promise((resolve, reject) => {
    const pending = httpRequest(
      { host: HOST, port, method, path: `/api/v1${path}`, headers },
      (response) => {
        let text = '';
        response.setEncoding('utf8');
        response.on('data', (chunk: string) => {
          text += chunk;
        });
        response.on('end', () => {
          resolve({ status: response.statusCode ?? 0, text });
        });
      },
    );
    pending.on('error', reject);
    pending.end(body);
  });
}

function eachBody<Route extends readonly unknown[]>(
  routes: readonly Route[],
): [...Route, string][] {
  return routes.flatMap((route) =>
    UNREADABLE_JSON_BODIES.map((body): [...Route, string] => [...route, body]),
  );
}

describe('Corpo da requisição', () => {
  let app: INestApplication<Server>;
  let port: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleRef.createNestApplication({ ...appOptions, logger: false });
    configureApp(app);
    await app.listen(0, HOST);
    port = (app.getHttpServer().address() as AddressInfo).port;
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(
    eachBody([
      ['GET', `/players/${PLAYER_ID}`, 200],
      ['HEAD', `/players/${PLAYER_ID}`, 200],
      ['DELETE', `/players/${PLAYER_ID}`, 204],
      ['POST', `/players/${PLAYER_ID}/sell`, 409],
    ] as const),
  )(
    'ignora o corpo em %s %s, que responde %i também com o corpo %s',
    async (method, path, status, body) => {
      const withoutBody = await send(port, method, path);
      const withBody = await send(port, method, path, body);

      expect(withoutBody.status).toBe(status);
      expect(withBody).toEqual(withoutBody);
    },
  );

  it.each(
    eachBody([
      ['POST', '/players'],
      ['PUT', `/players/${PLAYER_ID}`],
      ['PATCH', `/players/${PLAYER_ID}/condition`],
      ['POST', `/players/${PLAYER_ID}/buy`],
      ['POST', '/clubs'],
      ['PUT', '/clubs/1/lineup'],
      ['POST', '/matches'],
    ] as const),
  )('responde 400 em %s %s ao corpo %s', async (method, path, body) => {
    const response = await send(port, method, path, body);

    expect(response.status).toBe(400);
    expect(JSON.parse(response.text)).toEqual({
      message: INVALID_JSON_MESSAGE,
    });
  });
});
