import { Controller, Post, Req, Body } from '@nestjs/common';
import { TwilioService } from './twilio.service';
import { OperatorsBrowserService } from '../../operators-broswer/operators-broswer.service';
import { FcmService } from '../fcm/fcm.service';

@Controller('twilio')
export class TwilioController {
  constructor(
    private readonly twilioService: TwilioService,
    private readonly operatorsBrowserService: OperatorsBrowserService,
    private readonly fcmService: FcmService,
  ) {}

  @Post('webhook')
  async handleRoomEvents(@Body() body: any) {
    console.log('Received Twilio webhook event:', body);

    // Store the webhook event in the database
    await this.twilioService.storeWebhookEvent(body);

    // Forward the webhook to the guest
    const guestResponse = await this.twilioService.forwardToGuest(body);

    // Forward the webhook to Airxcall for operator availability
    const operatorAvailability = await this.twilioService.checkOperatorAvailability(body);

    // Notify operators via Firebase Cloud Messaging
    await this.notifyOperators(operatorAvailability);

    return { success: true, guestResponse, operatorAvailability };
  }

  private async notifyOperators(operatorAvailability: any) {
    const { availableOperators } = operatorAvailability;

    console.log('Notifying operators:', availableOperators);

    // For each available operator, get their actual FCM tokens from the database
    for (const operator of availableOperators) {
      try {
        // Get real FCM tokens from the database
        const fcmTokens = await this.operatorsBrowserService.getFcmTokensForOperator(operator.operator_id);
        
        console.log(`Found ${fcmTokens.length} FCM tokens for operator ${operator.operator_id}:`, fcmTokens);

        // Send notification to all FCM tokens for this operator
        for (const token of fcmTokens) {
          if (token) {
            try {
              await this.fcmService.sendNotification(
                token,
                'Incoming Call',
                'A guest is calling. Tap to join.',
                { 
                  callId: operator.callId,
                  operatorId: operator.operator_id,
                  timestamp: new Date().toISOString()
                }
              );
              console.log(`Notification sent successfully to token: ${token.substring(0, 20)}...`);
            } catch (notificationError) {
              console.error(`Failed to send notification to token ${token.substring(0, 20)}...:`, notificationError.message);
            }
          }
        }
      } catch (error) {
        console.error(`Error getting FCM tokens for operator ${operator.operator_id}:`, error.message);
      }
    }
  }

  @Post('webhook/test')
  async testWebhook(@Body() body?: any) {
    console.log('Testing webhook with mock data');

    // Create a mock webhook event
    const mockEvent = body || {
      StatusCallbackEvent: 'participant-connected',
      RoomSid: 'RM4836e13a069b31a91825b0713bc98a12', // Use the actual room SID from your created room
      RoomName: 'room-8d279314-f33e-408f-8720-686e157a5be8', // Use the actual room name
      ParticipantSid: 'PA123456789',
      ParticipantIdentity: 'guest-123',
      language: 'en',
      timestamp: new Date().toISOString()
    };

    console.log('Mock webhook event:', mockEvent);

    // Store the webhook event in the database
    await this.twilioService.storeWebhookEvent(mockEvent);

    // Forward the webhook to the guest (mock)
    const guestResponse = await this.twilioService.forwardToGuest(mockEvent);

    // Forward the webhook to Airxcall for operator availability (mock)
    const operatorAvailability = await this.twilioService.checkOperatorAvailability(mockEvent);

    // Notify operators via Firebase Cloud Messaging
    await this.notifyOperators(operatorAvailability);

    return { 
      success: true, 
      message: 'Test webhook processed successfully',
      guestResponse, 
      operatorAvailability 
    };
  }
}
