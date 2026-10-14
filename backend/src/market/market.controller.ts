import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiZodBody } from '../http/api-docs';
import { ParseIdPipe } from '../http/parse-id.pipe';
import { ZodValidationPipe } from '../http/zod-validation.pipe';
import {
  presentPurchase,
  presentSale,
  type PurchaseResponse,
  type SaleResponse,
} from './market.presenter';
import { purchaseSchema, type Purchase } from './market.schemas';
import { MarketService } from './market.service';

@ApiTags('Mercado')
@Controller()
export class MarketController {
  constructor(private readonly market: MarketService) {}

  @Post('players/:id/buy')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Compra um jogador livre pelo valor de mercado mais a taxa e cria o contrato (RN12 a RN14)',
  })
  @ApiZodBody(purchaseSchema)
  async buy(
    @Param('id', ParseIdPipe) playerId: number,
    @Body(new ZodValidationPipe(purchaseSchema)) purchase: Purchase,
  ): Promise<PurchaseResponse> {
    return presentPurchase(await this.market.buy(playerId, purchase));
  }

  @Post('players/:id/sell')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Vende o jogador pelo clube atual, com multa por fidelidade e comissão (RN15 e RN16)',
  })
  async sell(
    @Param('id', ParseIdPipe) playerId: number,
  ): Promise<SaleResponse> {
    return presentSale(await this.market.sell(playerId));
  }
}
