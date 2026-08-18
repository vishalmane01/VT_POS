import { Module, Global } from '@nestjs/common';
import { CloudSyncService } from './cloud-sync.service';

@Global()
@Module({
  providers: [CloudSyncService],
  exports: [CloudSyncService],
})
export class CloudSyncModule {}
