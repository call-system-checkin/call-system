import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TwilioController } from './twilio.controller';
import { TwilioService } from './twilio.service';
import { MongooseModule } from '@nestjs/mongoose';
import { WebhookEvent, WebhookEventSchema } from './schema/webhook-event.schema';
import { FcmService } from '../fcm/fcm.service';
import { FcmModule } from '../fcm/fcm.module';
import { OperatorsBrowserModule } from '../../operators-broswer/operators-browser.module'; // Import OperatorsBrowserModule
import { Operator, OperatorSchema } from '../../operators/schema/operators.schema'; // Import Operator schema
import { OperatorsModule } from '../../operators/operators.module'; // Import OperatorsModule

@Module({
  imports: [
    ConfigModule,
    FcmModule, // Import FcmModule to access FIREBASE_ADMIN
    OperatorsBrowserModule, // Import OperatorsBrowserModule to access OperatorsBrowserService
    OperatorsModule, // Add OperatorsModule to imports
    MongooseModule.forFeature([
      { name: WebhookEvent.name, schema: WebhookEventSchema },
      { name: Operator.name, schema: OperatorSchema }, // Register Operator schema
    ]),
  ],
  controllers: [TwilioController],
  providers: [TwilioService, FcmService],
  exports: [TwilioService],
})
export class TwilioModule {}
