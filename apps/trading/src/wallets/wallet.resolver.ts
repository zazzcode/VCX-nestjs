import { Query, Resolver } from '@nestjs/graphql';
import { UserId } from '@vcx/internal-auth';
import { Wallet } from './wallet.model.js';
import { WalletsService } from './wallets.service.js';

@Resolver()
export class WalletResolver {
  constructor(private readonly wallets: WalletsService) {}

  @Query(() => [Wallet], { name: 'wallet' })
  own(@UserId() caller: string): Promise<Wallet[]> {
    return this.wallets.ofUser(caller);
  }
}
