import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReservationController } from './reservation.controller';
import { ReservationService } from './reservation.service';
import { ReservationSchema } from './schema/reservation.entity';
import { ListingModule } from '../listing/listing.module';
import { PassportModule } from '../passport/passport.module';
import { SignatureSchema } from '../signature/schema/signature.entity';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Reservation', schema: ReservationSchema }]),
    MongooseModule.forFeature([
      { name: 'Signature', schema: SignatureSchema }
    ]),
    ListingModule,
    PassportModule
  ],
  controllers: [ReservationController],
  providers: [ReservationService],
  exports: [ReservationService]
})
export class ReservationModule {}
