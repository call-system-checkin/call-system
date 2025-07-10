import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { v4 as uuidv4 } from 'uuid';

@Controller('rooms') // Ensure this matches the base path for the endpoint
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post('create') // This matches the '/rooms/create' endpoint
  async createRoom(@Body() body: { operatorId: string; guestId: string }) {
    const { operatorId, guestId } = body;

    if (!operatorId || !guestId) {
      throw new BadRequestException('operatorId and guestId are required');
    }

    // Generate a unique room name
    const roomName = `room-${uuidv4()}`;

    // Create the Twilio room
    const room = await this.roomsService.createRoom(roomName);

    // Generate access tokens for operator and guest
    const operatorToken = this.roomsService.generateAccessToken(operatorId, roomName);
    const guestToken = this.roomsService.generateAccessToken(guestId, roomName);

    return {
      success: true,
      room,
      tokens: {
        operatorToken,
        guestToken,
      },
    };
  }
}
