import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportVerificationController } from './passport-verification.controller';
import { PassportVerificationService } from './passport-verification.service';
import { PassportVerification, PassportVerificationSchema } from './schema/passport-verification.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PassportVerification.name, schema: PassportVerificationSchema }
    ])
  ],
  controllers: [PassportVerificationController],
  providers: [PassportVerificationService],
  exports: [PassportVerificationService],
})
export class PassportVerificationModule {}