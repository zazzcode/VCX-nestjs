import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import { DecimalScalar } from '@vcx/graphql';
import { DOLLAR_SCALE, requireAboveZero } from '../money/money.js';
import { LedgerKind } from './ledger-entry.entity.js';
import { Wallet } from './wallet.model.js';
import { WalletsService } from './wallets.service.js';

@Resolver()
export class CreditWalletResolver {
  constructor(private readonly wallets: WalletsService) {}

  @Mutation(() => [Wallet])
  async creditWallet(
    @Args('userId', { type: () => ID }) userId: string,
    @Args('amount', { type: () => DecimalScalar }) amount: string,
  ): Promise<Wallet[]> {
    const minor = requireAboveZero(amount, DOLLAR_SCALE);
    await this.wallets.adjust(
      userId,
      'USD',
      minor,
      LedgerKind.DEPOSIT,
      'credit',
    );
    return this.wallets.ofUser(userId);
  }
}
