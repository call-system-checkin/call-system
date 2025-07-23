import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import * as AccessToken from 'twilio/lib/jwt/AccessToken';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose'; // Add Types import
import { WebhookEvent } from './schema/webhook-event.schema';
import { Operator } from '../../operators/schema/operators.schema';
import axios from 'axios';
import { OperatorsBrowserService } from '../../operators-broswer/operators-broswer.service';
import { FcmService } from '../fcm/fcm.service';
import { OperatorsService } from '../../operators/operators.service';


@Injectable()
export class TwilioService {
  private twilioClient: Twilio;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(WebhookEvent.name) private readonly webhookEventModel: Model<WebhookEvent>,
    @InjectModel(Operator.name) private readonly operatorModel: Model<Operator>,
    private readonly operatorsBrowserService: OperatorsBrowserService,
    private readonly fcmService: FcmService,
    private readonly operatorsService: OperatorsService,
  ) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    const apiKeySid = this.configService.get<string>('TWILIO_API_KEY_SID');
    const apiKeySecret = this.configService.get<string>('TWILIO_API_KEY_SECRET');

    // console.log('🔧 [TwilioService] Initializing with credentials:');
    // console.log('Account SID:', accountSid ? `${accountSid.substring(0, 10)}...` : '❌ MISSING');
    // console.log('Auth Token:', authToken ? `${authToken.substring(0, 10)}...` : '❌ MISSING');
    // console.log('API Key SID:', apiKeySid ? `${apiKeySid.substring(0, 10)}...` : '❌ MISSING');
    // console.log('API Key Secret:', apiKeySecret ? `${apiKeySecret.substring(0, 10)}...` : '❌ MISSING');

    // Verify the exact values match what we expect
    // console.log('🔍 [TwilioService] Expected Account SID starts with: ACb8b06890...');
    // console.log('🔍 [TwilioService] Expected API Key SID starts with: SK70ac7b06...');
    // console.log('🔍 [TwilioService] Actual Account SID:', accountSid === 'ACb8b0689050b4f4cffbf872de5dcf0613' ? '✅ MATCH' : '❌ MISMATCH');
    // console.log('🔍 [TwilioService] Actual API Key SID:', apiKeySid === 'SK70ac7b0605222fa9d83a92374fbec30b' ? '✅ MATCH' : '❌ MISMATCH');

    // if (!accountSid || !authToken) {
    //   throw new InternalServerErrorException('Twilio basic credentials are missing');
    // }

    // if (!apiKeySid || !apiKeySecret) {
    //   console.error('❌ [TwilioService] Missing API Key credentials - tokens will fail to generate');
    //   console.error('Please set TWILIO_API_KEY_SID and TWILIO_API_KEY_SECRET in your .env file');
    //   throw new InternalServerErrorException('Twilio API key credentials are missing');
    // }

    this.twilioClient = new Twilio(accountSid, authToken);
    console.log('✅ [TwilioService] Twilio client initialized successfully');
  }

  async createRoom(roomName: string): Promise<any> {
    try {
      const room = await this.twilioClient.video.v1.rooms.create({
        uniqueName: roomName,
        type: 'group',
        maxParticipants: 2, // <-- Increase this as needed
        recordParticipantsOnConnect: false,
        enableTurn: true,
        statusCallback: process.env.TWILIO_STATUS_CALLBACK, // Updated for local testing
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

      console.log('🎫 [TwilioService] Generating access token for:', { identity, roomName });
      console.log('🔑 [TwilioService] Using Account SID:', accountSid ? `${accountSid.substring(0, 10)}...` : '❌ MISSING');
      console.log('🔑 [TwilioService] Using API Key SID:', apiKeySid ? `${apiKeySid.substring(0, 10)}...` : '❌ MISSING');

      if (!apiKeySid || !apiKeySecret || !accountSid) {
        console.error('❌ [TwilioService] Missing required credentials for token generation');
        console.error('Account SID:', accountSid ? 'SET' : 'MISSING');
        console.error('API Key SID:', apiKeySid ? 'SET' : 'MISSING');
        console.error('API Key Secret:', apiKeySecret ? 'SET' : 'MISSING');
        throw new InternalServerErrorException('Twilio API key credentials are not properly configured');
      }

      // Create the access token with a 1 hour expiration
      const token = new AccessToken(accountSid, apiKeySid, apiKeySecret, { 
        identity,
        ttl: 3600 // 1 hour
      });

      // Create a video grant for the specific room
      const videoGrant = new AccessToken.VideoGrant({ room: roomName });
      token.addGrant(videoGrant);

      const jwt = token.toJwt();
      
      // Validate the generated token
      if (!jwt || !jwt.startsWith('eyJ')) {
        console.error('❌ [TwilioService] Generated token is invalid format:', jwt);
        throw new InternalServerErrorException('Generated token has invalid format');
      }

      console.log('✅ [TwilioService] Successfully generated JWT token:');
      console.log('Token length:', jwt.length);
      console.log('Token preview:', jwt.substring(0, 50) + '...');
      console.log('Token ends with:', '...' + jwt.substring(jwt.length - 20));
      
      return jwt;
    } catch (error) {
      console.error('❌ [TwilioService] Error generating Twilio access token:', error.message);
      console.error('❌ [TwilioService] Full error:', error);
      throw new InternalServerErrorException('Failed to generate access token: ' + error.message);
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

  // async forwardToGuest(event: any): Promise<any> {
  //   try {
  //     // Mock response for local testing - replace with actual guest server URL when ready
  //     console.log('Mock: Forwarding to guest server with event:', event);
  //     return {
  //       success: true,
  //       message: 'Mock guest server response',
  //       receivedEvent: event
  //     };
  //   } catch (error) {
  //     console.error('Error forwarding to guest:', error.message);
  //     throw new InternalServerErrorException('Failed to forward to guest');
  //   }
  // }

  async checkOperatorAvailability(event: { roomName: string; language: string; callId?: string; guestInfo?: any }) {
    console.log('🔍 Checking operator availability for event:', event);

    try {
      // Find all operators with at least one FCM token
      const operators = await this.operatorModel.find({ fcmTokens: { $exists: true, $not: { $size: 0 } } }).lean();

      if (!operators || operators.length === 0) {
        console.log('❌ No available operators found');
        return {
          success: false,
          availableOperators: [],
          unavailableOperators: []
        };
      }

      // Use provided callId or create one based on room name
      const callId = event.callId || `call-${Date.now()}`;

      // Prepare available operators with their tokens
      type AvailableOperator = {
        operator_id: string;
        fcm_token: string;
        callId: string;
        language: string;
        availability: string;
        roomName: string;
        guestName: string;
        guestEmail: string;
        guestLanguage: string;
      };
      const availableOperators: AvailableOperator[] = [];
      for (const operator of operators) {
        for (const token of operator.fcmTokens) {
          availableOperators.push({
            operator_id: operator._id.toString(),
            fcm_token: token,
            callId: callId,
            language: event.language,
            availability: 'available',
            roomName: event.roomName,
            guestName: event.guestInfo?.name || '',
            guestEmail: event.guestInfo?.email || '',
            guestLanguage: event.guestInfo?.language || event.language || 'en'
          });
        }
      }

      console.log('🔔 Notifying operators:', availableOperators);

      // Send FCM notifications to all tokens
      await this.notifyOperators({ availableOperators });

      return {
        success: true,
        availableOperators,
        unavailableOperators: []
      };

    } catch (error) {
      console.error('❌ Error checking operator availability:', error);
      return {
        success: false,
        availableOperators: [],
        unavailableOperators: []
      };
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
    console.log(`📊 Total operators to notify: ${availableOperators.length}`);

    if (!availableOperators || availableOperators.length === 0) {
      console.warn('No available operators to notify');
      return;
    }

    let successCount = 0;
    let failureCount = 0;

    for (const operator of availableOperators) {
      try {
        console.log(`📤 Sending notification to operator ${operator.operator_id} with FCM token: ${operator.fcm_token.substring(0, 20)}...`);
        
        // All values in data must be strings!
        await this.fcmService.sendNotification(
          operator.fcm_token,
          'Incoming Call',
          `A guest is calling. Name: ${operator.guestName}, Email: ${operator.guestEmail}, Language: ${operator.guestLanguage}`,
          {
            callId: operator.callId,
            operatorId: operator.operator_id,
            timestamp: new Date().toISOString(),
            language: operator.language || 'en',
            roomName: operator.roomName,
            guestName: operator.guestName,
            guestEmail: operator.guestEmail,
            guestLanguage: operator.guestLanguage
          }
        );
        
        successCount++;
        console.log(`✅ Notification sent successfully to operator ${operator.operator_id}`);
        
      } catch (notificationError) {
        failureCount++;
        console.error(`❌ Failed to send notification to operator ${operator.operator_id}:`, notificationError.message);

        // Handle invalid token errors and remove the token from the database
        if (notificationError.message.includes('Requested entity was not found')) {
          console.warn(`⚠️ Removing invalid FCM token for operator ${operator.operator_id}: ${operator.fcm_token}`);
          await this.operatorsBrowserService.removeInvalidFcmToken(operator.operator_id, operator.fcm_token);
        }
      }
    }

    console.log(`📈 Notification summary: ${successCount} successful, ${failureCount} failed out of ${availableOperators.length} total operators`);
  }

  // Add a debug method to test token generation
  // public debugTokenGeneration(identity: string = 'test-user', roomName: string = 'test-room'): string {
  //   try {
  //     console.log('🧪 [TwilioService] DEBUG: Testing token generation...');
  //     const token = this.generateAccessToken(identity, roomName);
  //     console.log('🧪 [TwilioService] DEBUG: Token generation successful!');
  //     return token;
  //   } catch (error) {
  //     console.error('🧪 [TwilioService] DEBUG: Token generation failed:', error);
  //     throw error;
  //   }
  // }
}