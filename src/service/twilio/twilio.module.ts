import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TwilioController } from './twilio.controller';
import { TwilioService } from './twilio.service';
import { MongooseModule } from '@nestjs/mongoose';
import { WebhookEvent, WebhookEventSchema } from './schema/webhook-event.schema';
import { FcmService } from '../fcm/fcm.service';
import { FcmModule } from '../fcm/fcm.module';
import { OperatorsBrowserModule } from '../../operators-broswer/operators-browser.module'; // Import OperatorsBrowserModule

@Module({
  imports: [
    ConfigModule,
    FcmModule, // Import FcmModule to access FIREBASE_ADMIN
    OperatorsBrowserModule, // Import OperatorsBrowserModule to access OperatorsBrowserService
    MongooseModule.forFeature([{ name: WebhookEvent.name, schema: WebhookEventSchema }]),
  ],
  controllers: [TwilioController],
  providers: [TwilioService, FcmService],
  exports: [TwilioService],
})
export class TwilioModule {}
