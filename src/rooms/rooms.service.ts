import { Injectable } from '@nestjs/common';
import { TwilioService } from '../service/twilio/twilio.service';

@Injectable()
export class RoomsService {
  constructor(private readonly twilioService: TwilioService) {}

  async createRoom(roomName: string): Promise<any> {
    return this.twilioService.createRoom(roomName);
  }

  generateAccessToken(identity: string, roomName: string): string {
    return this.twilioService.generateAccessToken(identity, roomName);
  }

  async checkOperatorAvailability(event: { operatorId: string; roomName: string; language: string }): Promise<any> {
    return this.twilioService.checkOperatorAvailability(event);
  }
}
