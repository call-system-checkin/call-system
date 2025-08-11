import { Controller, Post, Body, BadRequestException, Get, Param, Res, Req, Delete } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { v4 as uuidv4 } from 'uuid';
import { Response, Request } from 'express';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get('/history')
  async getCallHistory(
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const take = parseInt(req.query.take as string) || 10;
    const skip = parseInt(req.query.skip as string) || 0;

    console.log('[RoomsController] Getting call history with pagination:', { take, skip });
    const history = await this.roomsService.getCallHistory(take, skip);
    
    // Enrich history with FCM tokens for call-back functionality
    const enrichedHistory = await Promise.all(
      history.map(async (item) => {
        try {
          // The guestId in history is now the device string ID, look up by deviceId field
          const device = await this.roomsService.getDeviceById(item.guestId);
          
          console.log(`[RoomsController] Enriching history item ${item.callId} with device:`, {
            guestId: item.guestId,
            deviceFound: !!device,
            hasFcmToken: !!(device?.fcmToken),
            fcmTokenPreview: device?.fcmToken ? device.fcmToken.substring(0, 30) + '...' : 'none'
          });
          
          return {
            ...item,
            guestFcmToken: device?.fcmToken || null,
            guestDeviceType: item.guestDeviceType || device?.deviceType || 'Unknown'
          };
        } catch (error) {
          console.warn('[RoomsController] Could not enrich history item:', item.callId, error.message);
          return {
            ...item,
            guestFcmToken: null
          };
        }
      })
    );

    console.log('[RoomsController] Returning enriched call history, count:', enrichedHistory.length);
    return res.json({ success: true, history: enrichedHistory });
  }


  @Post('create') // This matches the '/rooms/create' endpoint
  async createRoom(@Body() body: { guestId: string; guestInfo?: any }) {
    const { guestId, guestInfo } = body;

    if (!guestId) {
      throw new BadRequestException('guestId is required');
    }

    // Generate a timestamp-based callId first
    const timestamp = Date.now();
    const callId = `call-${timestamp}`;
    
    // Use callId to create consistent room name that can be derived later
    const roomName = `room-${callId}`;
    console.log('🏠 [RoomsController] Creating room with name:', roomName);

    // Create the Twilio room
    const room = await this.roomsService.createRoom(roomName);

    // Generate SUPER unique identities for this session - ONLY for Twilio tokens, not for storage
    const random1 = Math.random().toString(36).substring(2, 15);
    const processId = process.pid || Math.floor(Math.random() * 10000);
    
    const uniqueOperatorId = `operator-${timestamp}-${processId}-${random1}`;
    // Use original guestId for guest token instead of generating new one
    const guestTokenIdentity = `${guestId}-token-${timestamp}`;

    // Generate access tokens
    const operatorToken = this.roomsService.generateAccessToken(uniqueOperatorId, roomName);
    const guestToken = this.roomsService.generateAccessToken(guestTokenIdentity, roomName);

    console.log('🎭 [RoomsController] Generated identities:', {
      operator: uniqueOperatorId,
      guestTokenIdentity: guestTokenIdentity,
      originalGuestId: guestId,
      room: roomName,
      callId: callId
    });

    // Check operator availability and send notifications with consistent callId and roomName
    console.log('🏠 [RoomsController] Checking operator availability and sending notifications...');
    const operatorAvailability = await this.roomsService.checkOperatorAvailability({
      operatorId: uniqueOperatorId,
      roomName,
      language: guestInfo?.language || 'en',
      callId: callId
    });

    // Save guest FCM token and device info for call-back using original guestId
    if (guestInfo?.fcmToken) {
      await this.roomsService.saveGuestFcmToken({
        callId,
        guestId, // Use the original registered guestId from the request
        fcmToken: guestInfo.fcmToken,
        deviceType: guestInfo.deviceType,
      });
    }

    return {
      success: true,
      room,
      callId: callId,
      tokens: {
        operatorToken,
        guestToken,
      },
      identities: {
        operatorIdentity: uniqueOperatorId,
        guestIdentity: guestTokenIdentity
      },
      operatorAvailability,
      guestInfo
    };
  }

  @Post('decline')
async declineCall(@Body() body: { callId: string }) {
  // Mark call as declined in DB if needed
  // Send FCM to guest: { type: 'CALL_DECLINED', callId }
  await this.roomsService.notifyGuestCallDeclined(body.callId);
  return { success: true };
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

  // @Get('debug/test-token')
  // async debugTestToken() {
  //   try {
  //     console.log('🧪 [RoomsController] Testing token generation...');
      
  //     const testIdentity = `test-${Date.now()}`;
  //     const testRoom = `test-room-${Date.now()}`;
      
  //     const token = this.roomsService.generateAccessToken(testIdentity, testRoom);
      
  //     return {
  //       success: true,
  //       debug: {
  //         identity: testIdentity,
  //         room: testRoom,
  //         token: token.substring(0, 50) + '...',
  //         tokenLength: token.length,
  //         tokenValid: token.startsWith('eyJ'),
  //         fullToken: token // Remove this in production
  //       }
  //     };
  //   } catch (error) {
  //     console.error('🧪 [RoomsController] Token generation test failed:', error);
  //     return {
  //       success: false,
  //       error: error.message,
  //       stack: error.stack
  //     };
  //   }
  // }

  @Get('guest-info/:callId')
  async getGuestInfo(@Param('callId') callId: string) {
    const guestInfo = await this.roomsService.getGuestInfoByCallId(callId);
    if (!guestInfo) {
      throw new BadRequestException('No guest info found for this call');
    }
    return { success: true, guestInfo };
  }

@Post('record-start')
async recordCallStart(@Body() body: { callId: string, deviceId: string, operatorId: string, guestDeviceType?: string }) {
  console.log('[RoomsController] recordCallStart called with:', body);
  
  try {
    // Validate required fields
    if (!body.callId || !body.deviceId || !body.operatorId) {
      throw new BadRequestException('Missing required fields: callId, deviceId, or operatorId');
    }

    // Try to lookup device by deviceId for additional info, but don't fail if not found
    let deviceType = body.guestDeviceType || 'Unknown';
    
    try {
      console.log('[RoomsController] Looking up device by deviceId:', body.deviceId);
      const device = await this.roomsService.getDeviceByDeviceId(body.deviceId);
      if (device) {
        deviceType = device.deviceType || deviceType;
        console.log('[RoomsController] Device found, using deviceType:', deviceType);
      } else {
        console.warn('[RoomsController] Device not found, using provided deviceType:', deviceType);
      }
    } catch (deviceError) {
      console.warn('[RoomsController] Device lookup failed, continuing with provided data:', deviceError.message);
    }
    
    const recordData = {
      callId: body.callId,
      guestId: body.deviceId, // Use deviceId as guestId for history storage
      operatorId: body.operatorId,
      guestDeviceType: deviceType,
    };
    
    console.log('[RoomsController] Recording call start with data:', recordData);
    await this.roomsService.recordCallStart(recordData);
    console.log('[RoomsController] Call start recorded successfully');
    
    return { success: true };
  } catch (error) {
    console.error('[RoomsController] Error in recordCallStart:', error);
    
    // Return more specific error information
    if (error instanceof BadRequestException) {
      throw error;
    }
    
    throw new BadRequestException(`Failed to record call start: ${error.message}`);
  }
}

@Post('record-end')
async recordCallEnd(@Body() body: { callId: string, deviceId?: string }) {
  console.log('[RoomsController] recordCallEnd called with:', body);
  
  try {
    // Validate required fields
    if (!body.callId) {
      throw new BadRequestException('Missing required field: callId');
    }
    
    console.log('[RoomsController] Recording call end for callId:', body.callId);
    await this.roomsService.recordCallEnd(body.callId);
    console.log('[RoomsController] Call end recorded successfully');
    
    return { success: true };
  } catch (error) {
    console.error('[RoomsController] Error in recordCallEnd:', error);
    throw new BadRequestException(`Failed to record call end: ${error.message}`);
  }
}

@Delete('history/:id/soft-delete')
async softDeleteHistory(@Param('id') id: string) {
  await this.roomsService.softDeleteHistory(id);
  return { success: true, message: 'Call history soft deleted.' };
}

@Delete('history/:id/hard-delete')
async hardDeleteHistory(@Param('id') id: string) {
  await this.roomsService.hardDeleteHistory(id);
  return { success: true, message: 'Call history hard deleted.' };
}

  // Temporary debug endpoint - remove in production
  // @Get('debug/database')
  // async debugDatabase() {
  //   try {
  //     console.log('[RoomsController] Debug database check...');
      
  //     // Check database connection
  //     const connectionState = this.roomsService.callHistoryModel.db.readyState;
  //     const dbName = this.roomsService.callHistoryModel.db.name;
  //     const collectionName = this.roomsService.callHistoryModel.collection.name;
      
  //     // Count total records
  //     const totalRecords = await this.roomsService.callHistoryModel.countDocuments();
      
  //     // Get sample records
  //     const sampleRecords = await this.roomsService.callHistoryModel.find().limit(3).exec();
      
  //     // Try to create a test record
  //     const testCallId = `debug-test-${Date.now()}`;
  //     const testRecord = new this.roomsService.callHistoryModel({
  //       callId: testCallId,
  //       guestId: 'debug-guest',
  //       operatorId: 'debug-operator',
  //       startedAt: new Date().toISOString(),
  //       status: 'Test',
  //       guestDeviceType: 'Debug',
  //       guestFcmToken: 'debug-token'
  //     });
      
  //     const savedTest = await testRecord.save();
  //     console.log('[RoomsController] Test record saved:', savedTest._id);
      
  //     // Clean up test record
  //     await this.roomsService.callHistoryModel.deleteOne({ _id: savedTest._id });
      
  //     return {
  //       success: true,
  //       debug: {
  //         connectionState: connectionState, // 1 = connected, 0 = disconnected, 2 = connecting
  //         dbName,
  //         collectionName,
  //         totalRecords,
  //         sampleRecords: sampleRecords.map(r => ({
  //           _id: r._id,
  //           callId: r.callId,
  //           guestId: r.guestId,
  //           startedAt: r.startedAt
  //         })),
  //         testRecordCreated: true,
  //         timestamp: new Date().toISOString()
  //       }
  //     };
  //   } catch (error) {
  //     console.error('[RoomsController] Debug database error:', error);
  //     return {
  //       success: false,
  //       error: error.message,
  //       stack: error.stack,
  //       timestamp: new Date().toISOString()
  //     };
  //   }
  // }
}















