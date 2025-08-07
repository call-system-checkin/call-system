import { Controller, Post, Body, InternalServerErrorException } from '@nestjs/common';
import { TwilioService } from './twilio.service';

@Controller('twilio')
export class TwilioController {
  constructor(private readonly twilioService: TwilioService) {}

  @Post('webhook')
  async handleWebhook(@Body() body: any) {
    console.log('🔄 Received Twilio webhook event:', body);

    try {
      const { StatusCallbackEvent, ParticipantSid, RoomName, language } = body;

      if(StatusCallbackEvent === 'participant-connected') {
        if (StatusCallbackEvent === 'participant-connected') {
        // Check operator availability
        const operatorAvailability = await this.twilioService.checkOperatorAvailability({
          roomName: RoomName,
          language,
        });

        if (!operatorAvailability.success || operatorAvailability.availableOperators.length === 0) {
          console.warn('No available operators to notify');
        }

        // Notify operators
        await this.twilioService.notifyOperators(operatorAvailability);

      }else if(StatusCallbackEvent === 'participant-disconnected'){

      }
    }

      // if (!ParticipantSid) {
      //   console.error('❌ ParticipantSid is missing in the webhook event');
      //   throw new InternalServerErrorException('ParticipantSid is missing in the webhook event');
      // }

      // // Use ParticipantSid directly as operatorId
      // const operatorId = ParticipantSid;
      // console.log(`🔍 Using operatorId: ${operatorId}`);

      // // Handle specific webhook events
      // if (StatusCallbackEvent === 'participant-connected') {
      //   console.log(`🔔 Participant connected in room: ${RoomName}`);

      //   // Check operator availability
      //   const operatorAvailability = await this.twilioService.checkOperatorAvailability({
      //     roomName: RoomName,
      //     language,
      //   });

      //   if (!operatorAvailability.success || operatorAvailability.availableOperators.length === 0) {
      //     console.warn('No available operators to notify');
      //     return {
      //       success: false,
      //       message: 'No available operators to notify',
      //     };
      //   }

      //   // Notify operators
      //   await this.twilioService.notifyOperators(operatorAvailability);

      //   return {
      //     success: true,
      //     message: 'Webhook processed successfully',
      //     operatorAvailability,
      //   };
      // }

      // console.warn(`Unhandled StatusCallbackEvent: ${StatusCallbackEvent}`);
      // return {
      //   success: true,
      //   message: `Unhandled event: ${StatusCallbackEvent}`,
      // };
    } catch (error) {
      console.error('❌ Error processing webhook:', error.message);
      throw new InternalServerErrorException('Failed to process webhook');
    }
  }
}


