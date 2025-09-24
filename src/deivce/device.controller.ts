import { Controller, Post, Body, Get, Param, Req, UnauthorizedException, Delete, Put } from '@nestjs/common';
import { DeviceService } from './device.service';
import { RoomsService } from '../rooms/rooms.service';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('online-checkin')
export class DeviceController {
  constructor(
    private readonly deviceService: DeviceService,
    private readonly roomsService: RoomsService,
  ) {}

  @Post('register_fcm_token')
  async registerDevice(@Body() body: { deviceId: string, guestId: string, deviceType?: string, fcmToken: string }, @Req() req) {
    checkApiKey(req);
    
    console.log('[DeviceController] Device registration request:', {
      deviceId: body.deviceId,
      deviceType: body.deviceType,
      hasFcmToken: !!(body.fcmToken && body.fcmToken !== 'no-fcm-token'),
      fcmTokenPreview: body.fcmToken ? body.fcmToken.substring(0, 30) + '...' : 'none'
    });
    
    try {
      const device = await this.deviceService.registerOrUpdateDevice(body);
      
      console.log('[DeviceController] Registration result:', {
        deviceId: device.deviceId,
        hasValidFcmToken: !!(device.fcmToken && device.fcmToken !== 'no-fcm-token'),
        lastUpdated: device.lastUpdated
      });
      
      return { 
        success: true, 
        device: {
          _id: device._id,
          deviceId: device.deviceId,
          deviceType: device.deviceType,
          hasValidFcmToken: !!(device.fcmToken && device.fcmToken !== 'no-fcm-token'),
          lastUpdated: device.lastUpdated
        }
      };
    } catch (error) {
      console.error('[DeviceController] Registration failed:', error.message);
      return {
        success: false,
        error: error.message,
        code: 'FCM_TOKEN_REQUIRED'
      };
    }
  }

  @Get('by-guest/:guestId')
  async getDeviceByGuestId(@Param('guestId') guestId: string, @Req() req) {
    checkApiKey(req);
    const device = await this.deviceService.getDeviceByGuestId(guestId);
    return { success: true, device };
  }

  @Get('devices/all')
  async getAllDevices(@Req() req) {
    checkApiKey(req);
    
    // Extract pagination parameters
    const take = parseInt(req.query.take as string) || 10; // Default to 10 if not provided
    const skip = parseInt(req.query.skip as string) || 0;
    
    console.log('[DeviceController] Getting devices with pagination:', { take, skip });
    
    const devices = await this.deviceService.getAllDevices(take, skip);
    return { success: true, devices, pagination: { take, skip, count: devices.length } };
  }

  @Delete(':deviceId')
  async deleteDevice(@Param('deviceId') deviceId: string, @Req() req) {
    checkApiKey(req);
    await this.deviceService.deleteDevice(deviceId);
    return { success: true, message: 'Device deleted.' };
  }

  @Post('call-back')
  async callBackToDevice(@Body() body: { deviceId?: string, fcmToken?: string, callId: string }, @Req() req) {
    checkApiKey(req);
    console.log('[DeviceController] callBackToDevice called with:', body);
    
    let fcmToken = '';
    let deviceType = '';
    let guestId = '';

    // If deviceId is provided, try to find device by deviceId
    if (body.deviceId) {
      const device = await this.deviceService.getDeviceByDeviceId(body.deviceId);
      console.log('[DeviceController] Device found by deviceId:', device);
      
      if (device && device.fcmToken) {
        fcmToken = device.fcmToken;
        deviceType = device.deviceType || '';
        guestId = device.deviceId;
      }
    }
    
    // If device not found by deviceId, or fcmToken provided directly
    if (!fcmToken && body.fcmToken) {
      fcmToken = body.fcmToken;
      deviceType = 'Unknown';
      guestId = `guest-${Date.now()}`;
      console.log('[DeviceController] Using provided FCM token directly');
    }
    
    if (!fcmToken) {
      return { success: false, message: 'No FCM token found for call-back.' };
    }
    
    // Use simpler room name format
    const callBackTimestamp = Date.now();
    const roomName = `callback-${callBackTimestamp}`;
    console.log('[DeviceController] Creating NEW room for call-back:', roomName);
    
    const timestamp = Date.now();
    const processId = process.pid || Math.floor(Math.random() * 10000);
    const random1 = Math.random().toString(36).substring(2, 15);
    const random2 = Math.random().toString(36).substring(2, 15);
    
    const guestIdentity = `guest-${timestamp}-${processId}-${random1}`;
    const operatorIdentity = `operator-${timestamp}-${processId}-${random2}`;
    
    const guestToken = this.roomsService.generateAccessToken(guestIdentity, roomName);
    const operatorToken = this.roomsService.generateAccessToken(operatorIdentity, roomName);

    // Try to send FCM notification to device, but don't fail if it doesn't work
    let fcmSent = false;
    try {
      await this.roomsService.notifyGuestCallBack({
        callId: body.callId,
        fcmToken,
        deviceType,
        guestId,
        roomName,
        guestToken,
        guestIdentity,
      });
      fcmSent = true;
      console.log('[DeviceController] FCM notification sent successfully');
    } catch (fcmError) {
      console.warn('[DeviceController] FCM notification failed, but continuing with call-back:', fcmError.message);
    }

    return { 
      success: true, 
      message: `Call back ${fcmSent ? 'notification sent to device' : 'tokens generated (FCM failed)'}.`, 
      roomName, 
      guestToken, 
      guestIdentity,
      operatorToken,
      operatorIdentity,
      fcmSent,
      callBackTimestamp
    };
  }



  // Add this POST endpoint for backwards compatibility with your client
  @Post('call-back/:deviceId')
  async callBackToDeviceByDeviceIdPost(
    @Param('deviceId') deviceId: string,
    @Body() body: { callId: string },
    @Req() req
  ) {
    checkApiKey(req);
    console.log('[DeviceController] callBackToDeviceByDeviceIdPost called with:', { deviceId, body });

    // Try to find device by deviceId or guestId (they might be the same)
    const device = await this.deviceService.getDeviceByDeviceIdOrGuestId(deviceId);
    console.log('[DeviceController] Device found:', device);

    if (!device) {
      return { success: false, message: 'No device found for this deviceId/guestId.' };
    }
    if (!device.fcmToken) {
      console.warn('[DeviceController] Device found but missing fcmToken:', device);
      return { success: false, message: 'No FCM token found for this device.' };
    }

    const roomName = `room-${body.callId}`;
    const timestamp = Date.now();
    const processId = process.pid || Math.floor(Math.random() * 10000);
    const random = Math.random().toString(36).substring(2, 15);
    const guestIdentity = `guest-${timestamp}-${processId}-${random}`;
    const guestToken = this.roomsService.generateAccessToken(guestIdentity, roomName);

    await this.roomsService.notifyGuestCallBack({
      callId: body.callId,
      fcmToken: device.fcmToken,
      deviceType: device.deviceType,
      guestId: device.guestId,
      roomName,
      guestToken,
      guestIdentity,
    });

    return { success: true, message: 'Call back notification sent to device.', roomName, guestToken, guestIdentity };
  }
}
