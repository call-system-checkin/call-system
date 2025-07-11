import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import * as AccessToken from 'twilio/lib/jwt/AccessToken';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WebhookEvent } from './schema/webhook-event.schema'; // Assume schema exists
import { Operator } from '../../operators/schema/operators.schema'; // Adjust the path as needed
import axios from 'axios';
import { OperatorsBrowserService } from '../../operators-broswer/operators-broswer.service';
import { FcmService } from '../fcm/fcm.service';


@Injectable()
export class TwilioService {
  private twilioClient: Twilio;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(WebhookEvent.name) private readonly webhookEventModel: Model<WebhookEvent>,
    @InjectModel(Operator.name) private readonly operatorModel: Model<Operator>, // Inject the operator model
    private readonly operatorsBrowserService: OperatorsBrowserService,
    private readonly fcmService: FcmService,
  ) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');

    if (!accountSid || !authToken) {
      throw new InternalServerErrorException('Twilio credentials are missing');
    }

    this.twilioClient = new Twilio(accountSid, authToken);
  }

  async createRoom(roomName: string): Promise<any> {
    try {
      const room = await this.twilioClient.video.v1.rooms.create({
        uniqueName: roomName,
        type: 'group',
        recordParticipantsOnConnect: false,
        enableTurn: true,
        statusCallback: 'http://localhost:3000/twilio/webhook', // Updated for local testing
        statusCallbackMethod: 'POST',
      });

      console.log('Twilio room created successfully:', room.sid);
      return room;
    } catch (error) {
      console.error('Error creating Twilio room:', error.message);
      console.error('Full error:', error);
      throw new InternalServerErrorException('Failed to create Twilio room');
    }
  }

  generateAccessToken(identity: string, roomName: string): string {
    try {
      const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
      const apiKeySid = this.configService.get<string>('TWILIO_API_KEY_SID');
      const apiKeySecret = this.configService.get<string>('TWILIO_API_KEY_SECRET');

      if (!apiKeySid || !apiKeySecret || !accountSid) {
        throw new InternalServerErrorException('Twilio API key credentials are not properly configured');
      }

      const token = new AccessToken(accountSid, apiKeySid, apiKeySecret, { identity });

      const videoGrant = new AccessToken.VideoGrant({ room: roomName });
      token.addGrant(videoGrant);

      return token.toJwt();
    } catch (error) {
      console.error('Error generating Twilio access token:', error.message);
      throw new InternalServerErrorException('Failed to generate access token');
    }
  }

  async storeWebhookEvent(event: any): Promise<any> {
    try {
      const webhookEvent = new this.webhookEventModel(event);
      return await webhookEvent.save();
    } catch (error) {
      console.error('Error storing webhook event:', error.message);
      throw new InternalServerErrorException('Failed to store webhook event');
    }
  }

  async forwardToGuest(event: any): Promise<any> {
    try {
      // Mock response for local testing - replace with actual guest server URL when ready
      console.log('Mock: Forwarding to guest server with event:', event);
      return {
        success: true,
        message: 'Mock guest server response',
        receivedEvent: event
      };
    } catch (error) {
      console.error('Error forwarding to guest:', error.message);
      throw new InternalServerErrorException('Failed to forward to guest');
    }
  }

  async checkOperatorAvailability(event: { operatorId: string; roomName: string; language: string }): Promise<any> {
    try {
      console.log('🔍 Checking operator availability for event:', event);

      const { operatorId } = event;

      if (!operatorId) {
        throw new Error('Operator ID is undefined');
      }

      // Fetch operator data from the database
      const operator = await this.getOperatorById(operatorId);

      if (!operator) {
        throw new Error(`Operator with ID ${operatorId} not found`);
      }

      console.log(`🔍 Operator fetched: ${operatorId}, FCM Tokens:`, operator.fcmTokens);

      if (!operator.fcmTokens || operator.fcmTokens.length === 0) {
        console.warn(`Operator with ID ${operatorId} has no FCM tokens`);
        return {
          success: false,
          availableOperators: [],
          message: `Operator with ID ${operatorId} has no valid FCM tokens`,
        };
      }

      const availableOperators = operator.fcmTokens.map((token) => ({
        operator_id: operatorId,
        fcm_token: token,
        callId: `call-${Date.now()}`,
        language: event.language || 'en',
        availability: 'available',
      }));

      return {
        success: true,
        availableOperators,
        unavailableOperators: [],
      };
    } catch (error) {
      console.error('❌ Error checking operator availability:', error.message);
      throw new InternalServerErrorException('Failed to check operator availability');
    }
  }

  // Add this method to fetch operator by ID
  async getOperatorById(operatorId: string): Promise<Operator | null> {
    try {
      return await this.operatorModel.findById(operatorId).exec();
    } catch (error) {
      console.error('Error fetching operator by ID:', error.message);
      return null;
    }
  }

  // Add a helper method to validate FCM tokens
  private async validateFcmToken(fcmToken: string): Promise<boolean> {
    try {
      console.log(`🔍 Validating FCM token: ${fcmToken}`);
      // Example: Use Firebase Admin SDK to validate the token
      // const response = await admin.messaging().send({ token: fcmToken, dryRun: true });
      return true; // Assume the token is valid for demonstration
    } catch (error) {
      console.error(`❌ Failed to validate FCM token: ${fcmToken}`, error.message);
      return false;
    }
  }

  // Add a helper method to remove invalid FCM tokens
  private async removeInvalidFcmToken(operatorId: string, fcmToken: string): Promise<void> {
    try {
      console.log(`Removing invalid FCM token for operator ${operatorId}: ${fcmToken}`);
      await this.operatorModel.updateOne(
        { _id: operatorId },
        { $pull: { fcmTokens: fcmToken } }
      );
      console.log(`Invalid FCM token removed successfully for operator ${operatorId}`);
    } catch (error) {
      console.error(`Failed to remove invalid FCM token for operator ${operatorId}:`, error.message);
    }
  }

  public async updateOperatorFcmToken(operatorId: string, fcmToken: string | null): Promise<void> {
    try {
      console.log(`Updating FCM token for operator ${operatorId}: ${fcmToken}`);
      if (fcmToken) {
        await this.operatorModel.updateOne(
          { _id: operatorId },
          { $addToSet: { fcmTokens: fcmToken } } // Add token to fcmTokens array
        );
      } else {
        await this.operatorModel.updateOne(
          { _id: operatorId },
          { $set: { fcmTokens: [] } } // Clear all tokens if null
        );
      }
      console.log(`FCM token updated successfully for operator ${operatorId}`);
    } catch (error) {
      console.error(`Failed to update FCM token for operator ${operatorId}:`, error.message);
    }
  }

  async notifyOperators(operatorAvailability: any) {
    const { availableOperators } = operatorAvailability;

    console.log('🔔 Notifying operators:', availableOperators);

    if (!availableOperators || availableOperators.length === 0) {
      console.warn('No available operators to notify');
      return;
    }

    for (const operator of availableOperators) {
      try {
        // Fetch the latest FCM token for the operator
        const fcmTokens = await this.operatorsBrowserService.getFcmTokensForOperator(operator.operator_id);
        if (!fcmTokens || fcmTokens.length === 0) {
          console.warn(`⚠️ No FCM tokens found for operator ${operator.operator_id}`);
          continue;
        }

        // Use only the latest FCM token
        const latestFcmToken = fcmTokens[fcmTokens.length - 1];
        console.log(`✅ Using latest FCM token for operator ${operator.operator_id}: ${latestFcmToken}`);

        try {
          // Send notification to the latest FCM token
          await this.fcmService.sendNotification(
            latestFcmToken,
            'Incoming Call',
            'A guest is calling. Tap to join.',
            {
              callId: operator.callId,
              operatorId: operator.operator_id,
              timestamp: new Date().toISOString(),
            },
          );
          console.log(`✅ Notification sent successfully to token: ${latestFcmToken.substring(0, 20)}...`);
        } catch (notificationError) {
          console.error(`❌ Failed to send notification to token ${latestFcmToken.substring(0, 20)}...:`, notificationError.message);

          // Handle invalid token errors and remove the token from the database
          if (notificationError.message.includes('Requested entity was not found')) {
            console.warn(`⚠️ Removing invalid FCM token: ${latestFcmToken}`);
            await this.operatorsBrowserService.removeInvalidFcmToken(operator.operator_id, latestFcmToken);
          }
        }
      } catch (error) {
        console.error(`❌ Error processing notifications for operator ${operator.operator_id}:`, error.message);
      }
    }
  }
}