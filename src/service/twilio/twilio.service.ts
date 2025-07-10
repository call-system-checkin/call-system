import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import * as AccessToken from 'twilio/lib/jwt/AccessToken';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WebhookEvent } from './schema/webhook-event.schema'; // Assume schema exists
import axios from 'axios';


@Injectable()
export class TwilioService {
  private twilioClient: Twilio;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(WebhookEvent.name) private readonly webhookEventModel: Model<WebhookEvent>,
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

  async checkOperatorAvailability(event: any): Promise<any> {
    try {
      // Mock response for local testing - replace with actual Airxcall server URL when ready
      console.log('Mock: Checking operator availability for event:', event);
      
      // Mock some available operators with FCM tokens from your database
      const mockAvailableOperators = [
        {
          operator_id: '686c94b4e3d481122d15024f', // Use actual operator ID from your database
          fcm_token: 'cIehxQVbOO1JxMR49h8qh7:APA91bG0DeF7_TJL2SSlvgPoEuLUn2QjI8KiqSbqh3Rddpikc1ggob0QICWWksHcn-cjqonSXn6INydRA5SPB_9Lfhp_AftIVemAgiYNfsw7YqK9scNMdI0',
          callId: `call-${Date.now()}`,
          language: event.language || 'en',
          availability: 'available'
        }
      ];

      return {
        success: true,
        availableOperators: mockAvailableOperators,
        unavailableOperators: []
      };
    } catch (error) {
      console.error('Error checking operator availability:', error.message);
      throw new InternalServerErrorException('Failed to check operator availability');
    }
  }
}
