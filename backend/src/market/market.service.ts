import { Injectable } from '@nestjs/common';
import type { Club, Prisma } from '@prisma/client';
import { findClub } from '../clubs/club.record';
import { BusinessRuleError, InvalidInputError } from '../domain/errors';
import {
  isLoyaltyWithinWindow,
  MARKET_LIMITS,
  quotePurchase,
  quoteSale,
  type ContractStatus,
  type SaleQuote,
} from '../domain/market';
import { formatCents, type Cents } from '../domain/money';
import { findActivePlayer, toPlayerView } from '../players/player.record';
import { centsFromDecimal, decimalFromCents } from '../prisma/columns';
import { PrismaService } from '../prisma/prisma.service';
import type { Purchase } from './market.schemas';
import { toTransactionView, type TransactionView } from './transaction.record';

export interface PurchaseReceipt {
  readonly transaction: TransactionView;
  readonly contract: {
    readonly purchaseValue: Cents;
    readonly loyaltyUntil: Date;
    readonly status: ContractStatus;
  };
  readonly clubCash: Cents;
}

export interface SaleReceipt {
  readonly transaction: TransactionView;
  readonly quote: SaleQuote;
  readonly clubCash: Cents;
}

async function moveCash(
  tx: Prisma.TransactionClient,
  club: Club,
  newCash: Cents,
): Promise<void> {
  const { count } = await tx.club.updateMany({
    where: { id: club.id, cash: club.cash },
    data: { cash: decimalFromCents(newCash) },
  });
  if (count === 0) {
    throw new BusinessRuleError(
      'O caixa do clube mudou durante a operação. Tente de novo.',
    );
  }
}

@Injectable()
export class MarketService {
  constructor(private readonly prisma: PrismaService) {}

  async buy(
    playerId: number,
    { club_id: clubId, loyalty_until: loyaltyUntil }: Purchase,
  ): Promise<PurchaseReceipt> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      if (!isLoyaltyWithinWindow(loyaltyUntil, now)) {
        throw new InvalidInputError(
          `loyalty_until: o fim da fidelidade deve ser depois do momento da compra e até ${MARKET_LIMITS.maxLoyaltyDays} dias depois dele.`,
        );
      }
      const player = toPlayerView(await findActivePlayer(tx, playerId));
      const club = await findClub(tx, clubId);
      await this.ensureCanBuy(tx, player.clubId, club.id, playerId);
      const cash = centsFromDecimal(club.cash);
      const quote = quotePurchase(player.marketValue, cash);
      if (!quote.withinCashLimit) {
        throw new BusinessRuleError(
          `O custo da compra (${formatCents(quote.cost, ',')}) passa de 50% do caixa do clube (${formatCents(cash, ',')}).`,
        );
      }
      const { count } = await tx.player.updateMany({
        where: { id: playerId, clubId: null, deletedAt: null },
        data: { clubId },
      });
      if (count === 0) {
        throw new BusinessRuleError('O jogador deixou de estar livre.');
      }
      const clubCash = cash - quote.cost;
      await moveCash(tx, club, clubCash);
      await tx.contract.create({
        data: {
          playerId,
          clubId,
          purchaseValue: decimalFromCents(quote.value),
          loyaltyUntil,
          status: 'ATIVO',
          startedAt: now,
        },
      });
      const transaction = await tx.marketTransaction.create({
        data: {
          clubId,
          playerId,
          playerName: player.name,
          type: 'COMPRA',
          value: decimalFromCents(quote.value),
          fee: decimalFromCents(quote.fee),
          penalty: decimalFromCents(0),
          cashChange: decimalFromCents(-quote.cost),
          createdAt: now,
        },
      });
      return {
        transaction: toTransactionView(transaction),
        contract: { purchaseValue: quote.value, loyaltyUntil, status: 'ATIVO' },
        clubCash,
      };
    });
  }

  async sell(playerId: number): Promise<SaleReceipt> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const player = toPlayerView(await findActivePlayer(tx, playerId));
      if (player.clubId === null) {
        throw new BusinessRuleError(
          'Jogador livre, sem clube, não pode ser vendido.',
        );
      }
      const club = await findClub(tx, player.clubId);
      const contract = await tx.contract.findFirstOrThrow({
        where: { playerId, clubId: club.id, status: 'ATIVO' },
      });
      const quote = quoteSale({
        marketValue: player.marketValue,
        purchaseValue: centsFromDecimal(contract.purchaseValue),
        loyaltyUntil: contract.loyaltyUntil,
        now,
      });
      const { count } = await tx.player.updateMany({
        where: { id: playerId, clubId: club.id },
        data: { clubId: null },
      });
      if (count === 0) {
        throw new BusinessRuleError('O jogador já saiu do clube.');
      }
      const clubCash = centsFromDecimal(club.cash) + quote.credit;
      await moveCash(tx, club, clubCash);
      await tx.contract.update({
        where: { id: contract.id },
        data: { status: quote.contractStatus, endedAt: now },
      });
      await tx.lineupSlot.deleteMany({ where: { playerId } });
      const transaction = await tx.marketTransaction.create({
        data: {
          clubId: club.id,
          playerId,
          playerName: player.name,
          type: 'VENDA',
          value: decimalFromCents(quote.value),
          fee: decimalFromCents(quote.commission),
          penalty: decimalFromCents(quote.penalty),
          profit: decimalFromCents(quote.profit),
          cashChange: decimalFromCents(quote.credit),
          createdAt: now,
        },
      });
      return { transaction: toTransactionView(transaction), quote, clubCash };
    });
  }

  private async ensureCanBuy(
    tx: Prisma.TransactionClient,
    currentClubId: number | null,
    clubId: number,
    playerId: number,
  ): Promise<void> {
    if (currentClubId !== null) {
      throw new BusinessRuleError('O jogador não está livre.');
    }
    const squadSize = await tx.player.count({
      where: { clubId, deletedAt: null },
    });
    if (squadSize >= MARKET_LIMITS.maxSquadSize) {
      throw new BusinessRuleError(
        `O elenco do clube já tem ${MARKET_LIMITS.maxSquadSize} jogadores.`,
      );
    }
    const previousSales = await tx.marketTransaction.count({
      where: { clubId, playerId, type: 'VENDA' },
    });
    if (previousSales > 0) {
      throw new BusinessRuleError(
        'O clube não pode comprar um jogador que ele mesmo já vendeu.',
      );
    }
  }
}
