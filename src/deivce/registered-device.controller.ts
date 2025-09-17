import { Controller, Post, Body, Get, Req, UnauthorizedException } from '@nestjs/common';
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

  // === ADMIN DEVICE REGISTRATION ENDPOINTS ===

  @Post('register-device')
  async adminRegisterDevice(
    @Body() body: { device_name: string; device_id: string },
    @Req() req: any
  ) {
    checkApiKey(req);
    
    try {
      const registrationResult = FeatureDeviceRegister.createDeviceRegistration(
        body.device_name,
        body.device_id
      );
      
      // Store in database
      const registeredDevice = await this.registeredDeviceService.createRegisteredDevice({
        device_token: registrationResult.device_token,
        device_name: body.device_name,
        registered_by: body.device_id,
        encrypted_payload: registrationResult.qr_data,
      });
      
      return {
        success: true,
        message: 'Device registered successfully',
        data: {
          device_token: registrationResult.device_token,
          device_name: body.device_name,
          access_url: registrationResult.access_url,
          // qr_data: registrationResult.qr_data,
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

  // === DEVICE AUTHENTICATION ENDPOINTS (no API key required) ===

  @Post('auth/validate')
  async validateDeviceAccess(
    @Body() body: { encrypted_token: string },
    @Req() req: any
  ) {
    // No API key check for this endpoint as it's for device authentication
    
    try {
      const validation = FeatureDeviceRegister.validateDeviceAccess(body.encrypted_token);
      
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error
        };
      }
      
      // Check if device is still active in database
      const registeredDevice = await this.registeredDeviceService.getRegisteredDeviceByToken(
        validation.deviceInfo.device_token
      );
      
      if (!registeredDevice || !registeredDevice.is_active) {
        return {
          success: false,
          error: 'Device access has been revoked'
        };
      }
      
      // Generate session token
      const sessionToken = FeatureDeviceRegister.generateDeviceSession(
        validation.deviceInfo.device_token
      );
      
      // Update access tracking
      await this.registeredDeviceService.trackDeviceAccess(validation.deviceInfo.device_token);
      
      return {
        success: true,
        message: 'Device validated successfully',
        data: {
          device_info: validation.deviceInfo,
          session_token: sessionToken,
          access_granted: true
        }
      };
    } catch (error) {
      console.error('[RegisteredDeviceController] Device validation failed:', error);
      return {
        success: false,
        error: 'Invalid device token'
      };
    }
  }

  @Post('check-device')
  async checkDevice(
    @Body() body: { device_id: string },
    @Req() req: any
  ) {
    checkApiKey(req);

    try {
      const validation = FeatureDeviceRegister.validateDeviceAccess(body.device_id);

      if (!validation.isValid) {
        return {
          status: 'success',
          deviceInfo: null
        };
      }

      const registeredDevice = await this.registeredDeviceService.getRegisteredDeviceByToken(
        validation.deviceInfo.device_token
      );

      if (!registeredDevice) {
        return {
          status: 'success',
          deviceInfo: null
        };
      }

      return {
        status: 'success',
        deviceInfo: {
          device_name: registeredDevice.device_name,
          registered_by: registeredDevice.registered_by,
          is_active: registeredDevice.is_active,
          created_at: registeredDevice.created_at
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
}