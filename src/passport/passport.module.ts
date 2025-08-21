import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportController } from './passport.controller';
import { PassportService } from './passport.service';
import { PassportSchema } from './schema/passport.entity';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Passport', schema: PassportSchema }])
  ],
  controllers: [PassportController],
  providers: [PassportService],
  exports: [PassportService, MongooseModule]
})
export class PassportModule {}
