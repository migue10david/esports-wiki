import { Global, Module } from '@nestjs/common';
import { DbService } from './db.service';
import { drizzleProvider, pgClientProvider } from './db.provider';

@Global()
@Module({
  providers: [pgClientProvider, drizzleProvider, DbService],
  exports: [pgClientProvider, drizzleProvider],
})
export class DbModule {}
