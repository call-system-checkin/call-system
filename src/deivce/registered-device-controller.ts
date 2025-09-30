import { Controller, Post, Body, Get, Param, Req, UnauthorizedException } from '@nestjs/common';
import { RegisteredDeviceService } from './registered-device.service';
import { FeatureDeviceRegister } from './operation/feature-device-register';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('online-checkin')
export class RegisteredDeviceController {
  constructor(
    private readonly registeredDeviceService: RegisteredDeviceService,
  ) {}

  // === ADMIN ENDPOINTS ===

  @Post('register-device')
  async adminRegisterDevice(
    @Body() body: { device_name: string; device_id: string; building_id: string; building_name: string },
    @Req() req: any
  ) {
    checkApiKey(req);
    
    try {
      const registrationResult = FeatureDeviceRegister.createDeviceRegistration(
        body.device_name,
        body.device_id
      );
      
      const registeredDevice = await this.registeredDeviceService.createRegisteredDevice({
        device_token: registrationResult.device_token,
        device_name: body.device_name,
        device_id: body.device_id,
        building_id: body.building_id,
        building_name: body.building_name,
        encrypted_payload: registrationResult.qr_data,
      });
      
      return {
        success: true,
        message: 'Device registered successfully',
        data: {
          device_token: registrationResult.device_token,
          device_id: body.device_id,
          device_name: body.device_name,
          building_id: body.building_id,
          building_name: body.building_name,
          access_url: registrationResult.short_url,
          created_at: registeredDevice.created_at
        }
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Admin device registration failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

    @Get('access/devices')
  async getAllDevices(@Req() req: any) {
    checkApiKey(req);
    
    try {
      // Extract pagination parameters from query
      const take = parseInt(req.query.take as string) || 6; // Default to 10 if not provided
      const skip = parseInt(req.query.skip as string) || 0;   // Default to 0 if not provided
      
      console.log('[RegisteredDeviceController] Getting devices with pagination:', { take, skip });
      
      const result = await this.registeredDeviceService.getAllRegisteredDevices(take, skip);
      
      return {
        success: true,
        total: result.total,
        data: result.devices.map(device => ({
          device_token: device.device_token,
          device_name: device.device_name,
          device_id: device.device_id,
          building_id: device.building_id,
          building_name: device.building_name,
          is_active: device.is_active,
          created_at: device.created_at,
          last_accessed: device.last_accessed,
          access_count: device.access_count
        })),
        pagination: { 
          take, 
          skip, 
          count: result.devices.length, 
          total: result.total 
        }
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Failed to get all devices:', error);
      return {
        success: false,
        error: 'Failed to retrieve devices'
      };
    }
  }

  @Get('registered-devices')
  async getRegisteredDevices(@Req() req: any) {
    checkApiKey(req);
    
    try {
      const devices = await this.registeredDeviceService.getAllRegisteredDevices();
      return {
        success: true,
        data: devices
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Failed to get registered devices:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @Post('revoke-device')
  async revokeDevice(
    @Body() body: { device_token: string; device_id: string },
    @Req() req: any
  ) {
    checkApiKey(req);
    
    try {
      const result = await this.registeredDeviceService.revokeRegisteredDevice(
        body.device_token,
        body.device_id
      );
      
      return {
        success: true,
        message: 'Device access revoked successfully',
        data: result
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Device revocation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // === DEVICE AUTHENTICATION ENDPOINTS ===

  @Post('auth/validate')
  async validateDevice(
    @Body() body: { device: string },
    @Req() req: any
  ) {
    // No API key check for device authentication
    
    try {
      // Handle both device tokens (DVC_) and encrypted payloads
      if (body.device && body.device.startsWith('DVC_')) {
        return await this.validateDeviceToken(body.device);
      } else {
        return await this.validateEncryptedPayload(body.device);
      }
    } catch (error) {
      console.error('[RegisteredDeviceController] Device validation failed:', error);
      return {
        success: false,
        error: 'Invalid device parameter'
      };
    }
  }

  @Post('check-device')
  async checkDevice(
    @Body() body: { device_id?: string; device_token?: string },
    @Req() req: any
  ) {
    try {
      // Support both device_id and device_token for flexibility
      const deviceToken = body.device_id || body.device_token;
      
      if (!deviceToken || !deviceToken.startsWith('DVC_')) {
        return {
          status: 'error',
          message: 'Invalid device token format. Token must start with DVC_'
        };
      }

      const registeredDevice = await this.registeredDeviceService.getRegisteredDeviceByToken(deviceToken);
      
      if (!registeredDevice) {
        return {
          status: 'error',
          message: 'Device not found or not registered'
        };
      }

      if (!registeredDevice.is_active) {
        return {
          status: 'error',
          message: 'Device has been revoked or is inactive'
        };
      }

      return {
        status: 'success',
        deviceInfo: {
          device_id: registeredDevice.device_id,
          device_name: registeredDevice.device_name,
          building_id: registeredDevice.building_id,
          building_name: registeredDevice.building_name,
          created_at: registeredDevice.created_at,
          last_accessed: registeredDevice.last_accessed
        }
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Check device failed:', error);
      return {
        status: 'error',
        message: 'Failed to check device'
      };
    }
  }

  // === PRIVATE HELPER METHODS ===

  private async validateDeviceToken(deviceToken: string) {
    const validation = FeatureDeviceRegister.validateDeviceByToken(deviceToken);
    
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }
    
    const registeredDevice = await this.registeredDeviceService.getRegisteredDeviceByToken(deviceToken);
    
    if (!registeredDevice || !registeredDevice.is_active) {
      return { success: false, error: 'Device is not registered or has been revoked' };
    }
    
    const sessionToken = FeatureDeviceRegister.generateDeviceSession(deviceToken);
    await this.registeredDeviceService.trackDeviceAccess(deviceToken);
    
    return {
      success: true,
      message: 'Device validated successfully',
      data: {
        device_info: {
          device_name: registeredDevice.device_name,
          device_id: registeredDevice.device_id,
          is_active: registeredDevice.is_active,
          created_at: registeredDevice.created_at
        },
        session_token: sessionToken,
        access_granted: true
      }
    };
  }

  private async validateEncryptedPayload(encryptedPayload: string) {
    const validation = FeatureDeviceRegister.validateDeviceAccess(encryptedPayload);
    
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }
    
    let deviceInfo = validation.deviceInfo;
    if (validation.deviceInfo.isMinimalPayload) {
      const registeredDevice = await this.registeredDeviceService.getRegisteredDeviceByToken(
        validation.deviceInfo.device_token
      );
      
      if (!registeredDevice || !registeredDevice.is_active) {
        return { success: false, error: 'Device is not registered or has been revoked' };
      }
      
      deviceInfo = {
        device_token: validation.deviceInfo.device_token,
        device_name: registeredDevice.device_name,
        device_id: registeredDevice.device_id,
        is_active: registeredDevice.is_active,
        created_at: registeredDevice.created_at
      };
    }
    
    const sessionToken = FeatureDeviceRegister.generateDeviceSession(validation.deviceInfo.device_token);
    await this.registeredDeviceService.trackDeviceAccess(validation.deviceInfo.device_token);
    
    return {
      success: true,
      message: 'Device validated successfully',
      data: {
        device_info: deviceInfo,
        session_token: sessionToken,
        access_granted: true
      }
    };
  }
}
