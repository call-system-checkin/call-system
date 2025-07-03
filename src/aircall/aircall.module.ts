import { Module } from '@nestjs/common';
import { AircallController } from './aircall.controller';
import { AircallService } from './aircall.service';

@Module({
  controllers: [AircallController],
  providers: [AircallService]
})
export class AircallModule {}
