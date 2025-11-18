import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DigitalSignatureController } from './digital-signature.controller';
import { DigitalSignatureService } from './digital-signature.service';
import { DigitalSignature, DigitalSignatureSchema } from './schema/digital-signature.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DigitalSignature.name, schema: DigitalSignatureSchema }
    ])
  ],
  controllers: [DigitalSignatureController],
  providers: [DigitalSignatureService],
  exports: [DigitalSignatureService],
})
export class DigitalSignatureModule {}