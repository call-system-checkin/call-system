import { Controller, Post, Body, BadRequestException, Get, Param, Res, Req, Delete } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { ReservationService } from '../reservation/reservation.service';
import { FeatureApprovePassport } from '../reservation/operation/feature_approve_passport';
import { v4 as uuidv4 } from 'uuid';
import { Response, Request } from 'express';

@Controller('online-checkin')
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly reservationService: ReservationService
  ) {}

  @Get('history')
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


  @Post('create-video-room') // This matches the '/rooms/create' endpoint
  async createRoom(@Body() body: { 
    guestId?: string; 
    guestInfo?: any; 
    code_confirmed?: string;
    device_id?: string;
    building_id?: string;
    building_name?: string;
    confirmation_code?: string;
    language?: string;
  }) {
    // Handle both old and new payload structures
    let guestId: string;
    let guestInfo: any = {};
    let code_confirmed: string | undefined;

    if (body.device_id) {
      // New payload structure from other services
      guestId = body.device_id;
      code_confirmed = body.confirmation_code;
      guestInfo = {
        language: body.language || 'en',
        building_id: body.building_id,
        building_name: body.building_name
      };
      console.log('[RoomsController] New payload structure detected:', {
        device_id: body.device_id,
        building_id: body.building_id,
        building_name: body.building_name,
        confirmation_code: body.confirmation_code,
        language: body.language
      });
    } else {
      // Original payload structure
      guestId = body.guestId || '';
      guestInfo = body.guestInfo || {};
      code_confirmed = body.code_confirmed;
    }

    console.log('[RoomsController] Creating room with code_confirmed:', code_confirmed);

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
        guestId,
        fcmToken: guestInfo.fcmToken,
        deviceType: guestInfo.deviceType,
        code_confirmed: code_confirmed ?? '' // Include code_confirmed here
      });
    }

    // Store code_confirmed in call history and perform reservation search
    let reservationData: any = null;
    if (code_confirmed) {
      console.log('[RoomsController] Storing code_confirmed:', code_confirmed);
      await this.roomsService.storeCodeConfirmed(callId, code_confirmed, guestId);
      
      // Search for reservation using the confirmation code
      try {
        console.log('[RoomsController] Searching reservation with code:', code_confirmed);
        reservationData = await this.reservationService.searchReservation(code_confirmed);
        console.log('[RoomsController] Reservation search result:', reservationData ? 'found' : 'not found');
      } catch (error) {
        console.warn('[RoomsController] Reservation search failed:', error.message);
      }
    }

    return {
      status: "success",
      message: "video_room_created",
      videoRoomInfo: {
        token: guestToken,
        roomName: room.uniqueName,
        roomId: room.sid,
        callId: callId
      },
      // operatorInfo: {
      //   token: operatorToken,
      //   identity: uniqueOperatorId,
      //   availableCount: operatorAvailability?.availableOperators?.length || 0
      // }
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

@Post('end-video-call')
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

@Post('store-code-confirmed')
async storeCodeConfirmed(
  @Body() body: { callId: string; code_confirmed?: string; guestId?: string },
  @Req() req: any
) {
  checkApiKey(req);
  if (!body.callId) {
    return { success: false, message: 'callId required' };
  }
  // Upsert code_confirmed into CallHistory (or similar)
  await this.roomsService.storeCodeConfirmed(body.callId, body.code_confirmed ?? '', body.guestId ?? '');
  return { success: true };
}

  @Get('call-info/:callId')
  async getCallInfo(@Param('callId') callId: string, @Req() req: any) {
    checkApiKey(req);
    
    // First try to find the call history record by callId in database
    const call = await this.roomsService.getCallHistoryByCallId(callId);
    
    if (call) {
      // Found in database
      return {
        success: true,
        code_confirmed: call.code_confirmed ?? '',
        guestId: call.guestId ?? '',
        source: 'database'
      };
    }
    
    // Not found in database, check in-memory guestFcmMap
    const guestInfo = await this.roomsService.getGuestInfoByCallId(callId);
    if (guestInfo && guestInfo.guestId) {
      console.log('[RoomsController] Found guest info in memory for callId:', callId);
      return {
        success: true,
        code_confirmed: (guestInfo as any).code_confirmed ?? '',
        guestId: guestInfo.guestId ?? '',
        source: 'memory'
      };
    }
    
    // Not found anywhere
    return { success: false, message: 'call_not_found' };
  }

@Post('search_reservations')
async searchReservations(
  @Body() body: { code_confirmed?: string; confirmation_code?: string },
  @Req() req: any
) {
  checkApiKey(req);
  
  // Handle both parameter names for backward compatibility
  const confirmationCode = body.code_confirmed || body.confirmation_code;
  
  if (!confirmationCode) {
    return { success: false, message: 'confirmation_code required' };
  }

  try {
    console.log('[RoomsController] Searching reservations with code:', confirmationCode);
    
    // Use the ReservationService to search for reservations
    const reservationData = await this.reservationService.searchReservation(confirmationCode);
    
    if (reservationData && reservationData.status === 'success') {
      return reservationData; // Return the full response from reservation service
    } else {
      return {
        status: 'error',
        message: 'Reservation not found'
      };
    }
  } catch (error) {
    console.error('[RoomsController] Reservation search error:', error);
    return {
      status: 'error',
      message: 'Error searching reservation'
    };
  }
}

@Post('approve-passport')
async approvePassport(
  @Body() body: { confirmation_code: string; approved?: boolean },
  @Req() req: any
) {
  checkApiKey(req);
  
  const confirmationCode = body.confirmation_code;
  const approved = body.approved !== undefined ? body.approved : true; // Default to approve
  
  if (!confirmationCode) {
    return { 
      success: false, 
      message: 'confirmation_code is required' 
    };
  }

  console.log('[RoomsController] Using FeatureApprovePassport for code:', confirmationCode, 'approved:', approved);
  
  // Use the feature class - same pattern as ReservationController
  const result = await FeatureApprovePassport.updatePassportStatus(this.reservationService, confirmationCode, approved);
  
  return {
    success: result.success,
    message: result.message,
    data: result.data || null
  };
}
 
}

function checkApiKey(req: any) {
  const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new Error('Invalid or missing X-API-KEY');
  }
}

