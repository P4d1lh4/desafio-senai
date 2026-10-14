import {
  BadRequestException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request, { type Response } from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { appOptions, configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

const INTERNAL_DETAIL = 'detalhe interno que não pode vazar';
const INTERNAL_ERROR_MESSAGE =
  'Erro interno do servidor. Tente novamente mais tarde.';
const INVALID_JSON_MESSAGE = 'O corpo da requisição não é um JSON válido.';
const STACK_FRAME = /\bat .+:\d+:\d+/;

@Controller('erros')
class ThrowingController {
  @Get('inesperado')
  unexpected(): never {
    throw new Error(INTERNAL_DETAIL);
  }

  @Get('servidor')
  server(): never {
    throw new InternalServerErrorException(INTERNAL_DETAIL);
  }

  @Get('nao-encontrado')
  notFound(): never {
    throw new NotFoundException('Jogador não encontrado.');
  }

  @Get('varias-mensagens')
  manyMessages(): never {
    throw new BadRequestException([
      'name é obrigatório.',
      'age deve ser inteiro.',
    ]);
  }
}

function expectJsonError(
  response: Response,
  status: number,
  message: string,
): void {
  expect(response.status).toBe(status);
  expect(response.headers['content-type']).toMatch(/^application\/json/);
  expect(response.body).toEqual({ message });
  expect(response.text).not.toMatch(STACK_FRAME);
}

describe('Contrato de erro da API', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ThrowingController],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication({ ...appOptions, logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 404 para rota inexistente', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/rota-inexistente',
    );

    expectJsonError(response, 404, 'Rota não encontrada.');
  });

  it('mantém o status e a mensagem de uma HttpException', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/erros/nao-encontrado',
    );

    expectJsonError(response, 404, 'Jogador não encontrado.');
  });

  it('junta numa só mensagem a lista de mensagens de uma HttpException', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/erros/varias-mensagens',
    );

    expectJsonError(
      response,
      400,
      'name é obrigatório.; age deve ser inteiro.',
    );
  });

  it.each(['{"a":', '10'])(
    'responde 400 quando o corpo JSON é %s',
    async (body) => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/qualquer')
        .set('Content-Type', 'application/json')
        .send(body);

      expectJsonError(response, 400, INVALID_JSON_MESSAGE);
    },
  );

  it.each(['inesperado', 'servidor'])(
    'responde 500 genérico sem expor o erro %s',
    async (route) => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/erros/${route}`,
      );

      expectJsonError(response, 500, INTERNAL_ERROR_MESSAGE);
      expect(response.text).not.toContain(INTERNAL_DETAIL);
    },
  );
});
