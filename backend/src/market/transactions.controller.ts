import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiZodQuery } from '../http/api-docs';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  presentTransactionHistory,
  type TransactionHistoryResponse,
} from './market.presenter';
import {
  transactionsQuerySchema,
  type TransactionsQuery,
} from './market.schemas';
import { TransactionsService } from './transactions.service';
import { CSV_CONTENT_TYPE, toTransactionsCsv } from './transactions-csv';

@ApiTags('Mercado')
@Controller('clubs/:id/transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get()
  @ApiOperation({
    summary: 'Histórico de compras e vendas do clube, com totais (RN17)',
  })
  @ApiZodQuery(transactionsQuerySchema)
  async history(
    @Param('id', ParseIdPipe) clubId: number,
    @Query(new ZodValidationPipe(transactionsQuerySchema))
    query: TransactionsQuery,
  ): Promise<TransactionHistoryResponse> {
    return presentTransactionHistory(
      await this.transactions.history(clubId, query),
    );
  }

  @Get('export')
  @ApiOperation({
    summary:
      'Exporta o histórico do clube em CSV, com os mesmos filtros (RN18)',
  })
  @ApiProduces(CSV_CONTENT_TYPE)
  @ApiZodQuery(transactionsQuerySchema)
  async export(
    @Param('id', ParseIdPipe) clubId: number,
    @Query(new ZodValidationPipe(transactionsQuerySchema))
    query: TransactionsQuery,
    @Res({ passthrough: true }) response: Response,
  ): Promise<string> {
    const { transactions } = await this.transactions.history(clubId, query);
    response.contentType(CSV_CONTENT_TYPE);
    return toTransactionsCsv(transactions);
  }
}
