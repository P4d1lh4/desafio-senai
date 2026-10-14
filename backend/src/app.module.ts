import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { parseEnv } from './config/env';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: parseEnv })],
})
export class AppModule {}
