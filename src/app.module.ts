import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GuestModule } from './guest/guest.module';
import { FcmModule } from './fcm/fcm.module';
import { AircallModule } from './aircall/aircall.module';
import { TwilioModule } from './twilio/twilio.module';
import { RoomsModule } from './rooms/rooms.module';
import { OperatorsModule } from './operators/operators.module';

@Module({
  imports: [GuestModule, OperatorsModule, RoomsModule, TwilioModule, AircallModule, FcmModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
