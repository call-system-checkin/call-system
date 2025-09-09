import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SignatureController } from './signature.controller';
import { SignatureService } from './signature.service';
import { SignatureSchema } from './schema/signature.entity';
import { CloudinaryService } from '../common/cloudinary.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Signature', schema: SignatureSchema },
      { name: 'Reservation', schema: {} } // You'll need to import the actual ReservationSchema
    ])
  ],
  controllers: [SignatureController],
  providers: [SignatureService, CloudinaryService],
  exports: [SignatureService, MongooseModule]
})
export class SignatureModule {}