import {
  BadRequestException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Param,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import request, { type Response } from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { appOptions, configureApp } from '../src/app.setup';
import {
  BusinessRuleError,
  InvalidInputError,
  NotFoundError,
} from '../src/domain/errors';
import { ParseIdPipe } from '../src/http/parse-id.pipe';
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

  @Get('dominio/dado-invalido')
  invalidInput(): never {
    throw new InvalidInputError('A fidelidade passa de 1.095 dias.');
  }

  @Get('dominio/inexistente')
  missing(): never {
    throw new NotFoundError('Clube não encontrado.');
  }

  @Get('dominio/regra')
  businessRule(): never {
    throw new BusinessRuleError('O jogador não está livre.');
  }

  @Get('ids/:id')
  byId(@Param('id', ParseIdPipe) id: number): { id: number } {
    return { id };
  }

  @Get('banco/sigla-repetida')
  duplicateAcronym(): never {
    throw new Prisma.PrismaClientKnownRequestError(INTERNAL_DETAIL, {
      code: 'P2002',
      clientVersion: Prisma.prismaVersion.client,
      meta: { modelName: 'Club', target: ['sigla'] },
    });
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

  it.each([
    ['dado-invalido', 400, 'A fidelidade passa de 1.095 dias.'],
    ['inexistente', 404, 'Clube não encontrado.'],
    ['regra', 409, 'O jogador não está livre.'],
  ])('traduz o erro de domínio %s para %i', async (route, status, message) => {
    const response = await request(app.getHttpServer()).get(
      `/api/v1/erros/dominio/${route}`,
    );

    expectJsonError(response, status, message);
  });

  it.each(['abc', '0', '01', '1.5', '2147483648'])(
    'responde 404 ao id %s fora do formato na URL',
    async (id) => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/erros/ids/${id}`,
      );

      expectJsonError(response, 404, `Nenhum registro com o id "${id}".`);
    },
  );

  it.each(['%E0', '%', '1%ZZ'])(
    'responde 404 em JSON ao id com codificação inválida %s',
    async (id) => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/erros/ids/${id}`,
      );

      expectJsonError(response, 404, 'Rota não encontrada.');
    },
  );

  it('responde 409 em JSON à violação de unicidade do banco, sem expor o erro', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/erros/banco/sigla-repetida',
    );

    expectJsonError(response, 409, 'Já existe um clube com essa sigla.');
    expect(response.text).not.toContain(INTERNAL_DETAIL);
  });
});
