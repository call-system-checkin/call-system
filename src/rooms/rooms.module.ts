import { Module } from '@nestjs/common';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Operator, OperatorSchema } from 'src/operators/schema/operators.schema';
import { OperatorBrowser, OperatorBrowserSchema } from 'src/operators-broswer/schema/operators.schema';
import { Room, RoomSchema } from './schema/room.schema';
import { ConfigModule } from '@nestjs/config';
import { TwilioModule } from '../service/twilio/twilio.module';
import { CallHistorySchema } from './schema/call-history.entity';
import { DeviceSchema } from 'src/deivce/schema/device.schema';
import { ReservationModule } from '../reservation/reservation.module';

@Module({
  imports: [
    ConfigModule, // Ensure ConfigModule is imported
    TwilioModule, // Import TwilioModule
    ReservationModule, // Import ReservationModule to access ReservationService
    MongooseModule.forFeature([
      { name: Room.name, schema: RoomSchema },
      { name: Operator.name, schema: OperatorSchema },
      { name: OperatorBrowser.name, schema: OperatorBrowserSchema },
      { name: 'CallHistory', schema: CallHistorySchema },
      { name: 'Device', schema: DeviceSchema }, // <-- Add this line
    ]),
  ],
  providers: [RoomsService],
  controllers: [RoomsController],
  exports: [
    RoomsService, // <-- Add this line to export RoomsService
    MongooseModule.forFeature([
      { name: Room.name, schema: RoomSchema }
    ])
  ]
})
export class RoomsModule {}
