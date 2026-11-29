import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { labMarkets, labStart, labUsers } from '@vcx/lab-data';
import { DataSource, type DeepPartial } from 'typeorm';
import {
  COIN_SCALE,
  DOLLAR_SCALE,
  everyAsset,
  toDecimal,
  toMinorUnits,
} from '../money/money.js';
import { MarketEntity } from '../markets/market.entity.js';
import { PriceTickEntity } from '../markets/price-tick.entity.js';
import { OrderEntity } from '../orders/order.entity.js';
import { ReportsService } from '../reports/reports.service.js';
import { ReportEntity } from '../reports/report.entity.js';
import { TradeEntity } from '../trades/trade.entity.js';
import {
  LedgerEntryEntity,
  LedgerKind,
} from '../wallets/ledger-entry.entity.js';
import { WalletEntity } from '../wallets/wallet.entity.js';
import { openOrders } from './orders.js';
import { seedTrades } from './trades.js';

/** A decimal string as whole cents, which every seeded price is. */
const cents = (amount: string): string => {
  const minor = toMinorUnits(amount, DOLLAR_SCALE);
  if (minor === null) {
    throw new Error(`The seed price ${amount} is not a whole number of cents`);
  }
  return minor;
};

/**
 * The fake data of this service. Nothing here is real, and nothing is random:
 * every run loads the same rows, with the same identifiers.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly reports: ReportsService,
  ) {}

  /** Loads the fake data. Every start does; so does every reset. */
  async load(): Promise<void> {
    // First the tables, because a scenario is allowed to drop one and reset has to undo that.
    await this.dataSource.synchronize();
    for (const entity of [
      TradeEntity,
      PriceTickEntity,
      LedgerEntryEntity,
      WalletEntity,
      ReportEntity,
      MarketEntity,
      OrderEntity,
    ]) {
      await this.dataSource.getRepository(entity).clear();
    }
    await this.seedMarkets();
    await this.seedWallets();
    await this.seedOrders();
    await this.seedTrades();
    await this.seedReports();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.load();
  }

  /** Five markets, each with the reference price the lab's shared data starts it at. */
  private async seedMarkets(): Promise<void> {
    await this.dataSource.getRepository(MarketEntity).insert(
      labMarkets.map((market) => ({
        symbol: market.symbol,
        baseAsset: market.baseAsset,
        quoteAsset: market.quoteAsset,
        referencePrice: cents(market.referencePrice),
        tickedAt: labStart,
      })),
    );
  }

  /** Five users with a wallet for every asset: the starting dollars, and nothing of any coin. */
  private async seedWallets(): Promise<void> {
    const walletRows: DeepPartial<WalletEntity>[] = [];
    const ledgerRows: DeepPartial<LedgerEntryEntity>[] = [];
    for (const user of labUsers) {
      if (user.startingUsdCents === null) {
        continue;
      }
      for (const asset of everyAsset) {
        walletRows.push({
          userId: user.id,
          asset,
          balance: asset === 'USD' ? String(user.startingUsdCents) : '0',
        });
      }
      // The starting dollars have a ledger entry, so a balance is always the sum of its entries.
      ledgerRows.push({
        userId: user.id,
        asset: 'USD',
        amount: String(user.startingUsdCents),
        kind: LedgerKind.DEPOSIT,
        reference: 'seed',
        createdAt: labStart,
      });
    }
    await this.dataSource.getRepository(WalletEntity).insert(walletRows);
    await this.dataSource.getRepository(LedgerEntryEntity).insert(ledgerRows);
  }

  /** Two resting limit orders per market, from different users. */
  private async seedOrders(): Promise<void> {
    await this.dataSource.getRepository(OrderEntity).insert(openOrders());
    // The reference is `ord-`, then the id: written once the rows have ids.
    await this.dataSource.query(
      `UPDATE orders SET reference = CONCAT('ord-', id)`,
    );
  }

  /** Three trades per market, against the resting orders. */
  private async seedTrades(): Promise<void> {
    await this.dataSource.getRepository(TradeEntity).insert(seedTrades());
  }

  /** One statement per user, as a file under the run's reports directory and a row that names it. */
  private async seedReports(): Promise<void> {
    await this.reports.clearFiles();
    for (const user of labUsers) {
      if (user.startingUsdCents === null) {
        continue;
      }
      const wallets = await this.dataSource
        .getRepository(WalletEntity)
        .find({ where: { userId: user.id }, order: { asset: 'ASC' } });
      const storedName = `statement-${user.id}.csv`;
      const contents = [
        'statement',
        'asset,balance',
        ...wallets.map(
          (wallet) =>
            `${wallet.asset},${toDecimal(wallet.balance, wallet.asset === 'USD' ? DOLLAR_SCALE : COIN_SCALE)}`,
        ),
      ].join('\n');
      await this.reports.write(storedName, `${contents}\n`);
      await this.dataSource.getRepository(ReportEntity).insert({
        userId: user.id,
        kind: 'statement',
        storedName,
        createdAt: labStart,
      });
    }
  }
}
