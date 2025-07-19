import { Controller, Post, Body, BadRequestException, Get, Param } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { v4 as uuidv4 } from 'uuid';

@Controller('rooms') // Ensure this matches the base path for the endpoint
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post('create') // This matches the '/rooms/create' endpoint
  async createRoom(@Body() body: { operatorId: string; guestId: string; guestInfo?: any }) {
    const { operatorId, guestId, guestInfo } = body;

    if (!operatorId || !guestId) {
      throw new BadRequestException('operatorId and guestId are required');
    }

    // Generate a timestamp-based callId first
    const timestamp = Date.now();
    const callId = `call-${timestamp}`;
    
    // Use callId to create consistent room name that can be derived later
    const roomName = `room-${callId}`;

    // Create the Twilio room
    const room = await this.roomsService.createRoom(roomName);

    // Generate SUPER unique identities for this session
    const random1 = Math.random().toString(36).substring(2, 15);
    const random2 = Math.random().toString(36).substring(2, 15);
    const processId = process.pid || Math.floor(Math.random() * 10000);
    
    const uniqueOperatorId = `operator-${timestamp}-${processId}-${random1}`;
    const uniqueGuestId = `guest-${timestamp}-${processId}-${random2}`;

    // Generate access tokens for operator and guest with unique identities
    const operatorToken = this.roomsService.generateAccessToken(uniqueOperatorId, roomName);
    const guestToken = this.roomsService.generateAccessToken(uniqueGuestId, roomName);

    console.log('🎭 [RoomsController] Generated SUPER unique identities:', {
      operator: uniqueOperatorId,
      guest: uniqueGuestId,
      room: roomName,
      callId: callId
    });

    // Check operator availability and send notifications with consistent callId and roomName
    console.log('🏠 [RoomsController] Checking operator availability and sending notifications...');
    const operatorAvailability = await this.roomsService.checkOperatorAvailability({
      operatorId,
      roomName,
      language: guestInfo?.language || 'en',
      callId: callId // Pass the callId to ensure consistency
    });

    console.log('🏠 [RoomsController] Operator availability result:', operatorAvailability);

    return {
      success: true,
      room,
      callId: callId, // Include callId in response
      tokens: {
        operatorToken,
        guestToken,
      },
      identities: {
        operatorIdentity: uniqueOperatorId,
        guestIdentity: uniqueGuestId
      },
      operatorAvailability,
      guestInfo
    };
  }

  @Post('join')
  async joinRoom(@Body() body: { roomName: string; identity: string; userType: 'operator' | 'guest' }) {
    try {
      const { roomName, identity, userType } = body;
      
      console.log(`🚪 [RoomsController] ${userType} joining room:`, roomName);
      
      if (!roomName || !identity) {
        throw new BadRequestException('roomName and identity are required');
      }
      
      // Create SUPER unique identity to avoid duplicate identity errors
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 15); // Longer random string
      const processId = process.pid || Math.floor(Math.random() * 10000);
      const uniqueIdentity = `${userType}-${timestamp}-${processId}-${random}`;
      
      console.log(`🎭 [RoomsController] Generated SUPER unique identity: ${uniqueIdentity} for ${userType}`);
      
      // Generate token for the existing room with unique identity
      const token = this.roomsService.generateAccessToken(uniqueIdentity, roomName);
      
      console.log(`🎫 [RoomsController] Generated ${userType} token for room:`, roomName);
      
      return {
        success: true,
        token,
        roomName,
        userType,
        identity: uniqueIdentity
      };
    } catch (error) {
      console.error('❌ [RoomsController] Error joining room:', error);
      throw new BadRequestException('Failed to join room');
    }
  }

  @Get(':callId')
  async getRoomDetails(@Param('callId') callId: string) {
    try {
      console.log('🔍 [RoomsController] Getting room details for callId:', callId)
      
      // Use consistent room naming: room-call-timestamp
      const roomName = `room-${callId}`;
      
      console.log('🏠 [RoomsController] Derived room name:', roomName)
      
      // Generate SUPER unique identities
      const timestamp = Date.now();
      const random1 = Math.random().toString(36).substring(2, 15);
      const random2 = Math.random().toString(36).substring(2, 15);
      const processId = process.pid || Math.floor(Math.random() * 10000);
      
      const operatorId = `operator-${timestamp}-${processId}-${random1}`;
      const guestId = `guest-${timestamp}-${processId}-${random2}`;
      
      console.log('🎭 [RoomsController] Generated identities:', { operatorId, guestId });
      console.log('🎫 [RoomsController] About to generate tokens for room:', roomName);
      
      const operatorToken = this.roomsService.generateAccessToken(operatorId, roomName);
      const guestToken = this.roomsService.generateAccessToken(guestId, roomName);
      
      console.log('✅ [RoomsController] Successfully generated tokens');
      console.log('🎭 [RoomsController] Operator identity:', operatorId);
      console.log('🎭 [RoomsController] Guest identity:', guestId);
      console.log('🎫 [RoomsController] Operator token (first 50):', operatorToken.substring(0, 50) + '...');
      
      
      const response = {
        success: true,
        data: {
          callId,
          roomName,
          operatorToken,
          guestToken,
          operatorIdentity: operatorId,
          guestIdentity: guestId
        }
      };
      
      console.log('✅ [RoomsController] Successfully returning room details');
      return response;
    } catch (error) {
      console.error('❌ [RoomsController] Error getting room details:', error);
      console.error('❌ [RoomsController] Error stack:', error.stack);
      throw new BadRequestException('Failed to get room details: ' + error.message);
    }
  }

  @Get('debug/test-token')
  async debugTestToken() {
    try {
      console.log('🧪 [RoomsController] Testing token generation...');
      
      const testIdentity = `test-${Date.now()}`;
      const testRoom = `test-room-${Date.now()}`;
      
      const token = this.roomsService.generateAccessToken(testIdentity, testRoom);
      
      return {
        success: true,
        debug: {
          identity: testIdentity,
          room: testRoom,
          token: token.substring(0, 50) + '...',
          tokenLength: token.length,
          tokenValid: token.startsWith('eyJ'),
          fullToken: token // Remove this in production
        }
      };
    } catch (error) {
      console.error('🧪 [RoomsController] Token generation test failed:', error);
      return {
        success: false,
        error: error.message,
        stack: error.stack
      };
    }
  }
}

















