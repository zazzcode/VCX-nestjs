import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { Wallet } from './wallet.model.js';
import { WalletsService } from './wallets.service.js';

@Resolver()
export class WalletOfResolver {
  constructor(private readonly wallets: WalletsService) {}

  @Query(() => [Wallet])
  walletOf(
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<Wallet[]> {
    return this.wallets.ofUser(userId);
  }
}
