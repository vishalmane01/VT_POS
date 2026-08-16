import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    try {
      await this.$connect();
      console.log('✅ Successfully connected to PostgreSQL Database!');
    } catch (err: any) {
      console.error('⚠️ Could not connect to Cloud Database:', err.message);
      console.error('👉 Please verify your database password in .env or reset it in Supabase Dashboard -> Settings -> Database.');
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
