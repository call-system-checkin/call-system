import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class DeviceService {

  constructor(
    @InjectModel('Device')
    private readonly deviceModel: Model<any>,
  ) {}

  async registerOrUpdateDevice({ deviceId, guestId, deviceType, fcmToken }: { deviceId: string, guestId: string, deviceType?: string, fcmToken: string }) {
    try {
      console.log('[DeviceService] Checking existing device registration for:', deviceId);
      
      // Reject registration if no valid FCM token
      if (!fcmToken || fcmToken === 'no-fcm-token' || fcmToken.trim() === '') {
        console.log('[DeviceService] ❌ Registration rejected - no valid FCM token provided');
        throw new Error('FCM token is required for device registration. Please enable notifications and try again.');
      }
      
      // Validate FCM token format (basic check)
      if (!fcmToken.includes(':') || fcmToken.length < 50) {
        console.log('[DeviceService] ❌ Registration rejected - invalid FCM token format');
        throw new Error('Invalid FCM token format. Please refresh the page and try again.');
      }
      
      console.log(`[DeviceService] ✅ Valid FCM token provided: ${fcmToken.substring(0, 30)}...`);
      
      // Find existing device by deviceId and guestId
      const existingDevice = await this.deviceModel.findOne({ deviceId, guestId });
      
      if (existingDevice) {
        console.log('[DeviceService] Device already exists, checking FCM token...');
        
        const currentFcmToken = existingDevice.fcmToken;
        const newFcmToken = fcmToken;
        
        console.log(`[DeviceService] Current FCM token: ${currentFcmToken?.substring(0, 30)}...`);
        console.log(`[DeviceService] New FCM token: ${newFcmToken?.substring(0, 30)}...`);
        
        // Check if FCM token has changed (exact match)
        if (currentFcmToken === newFcmToken) {
          console.log('[DeviceService] ✅ FCM token unchanged, updating timestamp and device type only');
          existingDevice.lastUpdated = new Date();
          existingDevice.deviceType = deviceType || existingDevice.deviceType;
          return await existingDevice.save();
        } else {
          console.log('[DeviceService] 🔄 FCM token changed, updating device registration');
          console.log(`[DeviceService] Old token: ${currentFcmToken?.substring(0, 30)}...`);
          console.log(`[DeviceService] New token: ${newFcmToken?.substring(0, 30)}...`);
          
          // Clean up any other devices with the NEW FCM token to prevent duplicates across devices
          const duplicateTokenDevices = await this.deviceModel.find({
            fcmToken: newFcmToken,
            $or: [
              { deviceId: { $ne: deviceId } },
              { guestId: { $ne: guestId } }
            ]
          });
          
          if (duplicateTokenDevices.length > 0) {
            console.log(`[DeviceService] Found ${duplicateTokenDevices.length} other devices with same FCM token, cleaning up...`);
            await this.deviceModel.deleteMany({
              fcmToken: newFcmToken,
              $or: [
                { deviceId: { $ne: deviceId } },
                { guestId: { $ne: guestId } }
              ]
            });
            console.log('[DeviceService] Cleaned up duplicate FCM tokens from other devices');
          }
          
          // Update with new FCM token
          existingDevice.fcmToken = newFcmToken;
          existingDevice.deviceType = deviceType || existingDevice.deviceType;
          existingDevice.lastUpdated = new Date();
          
          const updatedDevice = await existingDevice.save();
          console.log('[DeviceService] ✅ Device updated with new FCM token');
          return updatedDevice;
        }
      } else {
        console.log('[DeviceService] 🆕 New device registration');
        
        // Before creating new device, clean up any existing devices with the same FCM token
        const existingTokenDevices = await this.deviceModel.find({ fcmToken });
        if (existingTokenDevices.length > 0) {
          console.log(`[DeviceService] Found ${existingTokenDevices.length} existing devices with same FCM token, cleaning up...`);
          await this.deviceModel.deleteMany({ fcmToken });
          console.log('[DeviceService] Cleaned up existing devices with same FCM token');
        }
        
        // Create new device
        const newDevice = await this.deviceModel.create({
          deviceId,
          guestId,
          deviceType,
          fcmToken,
          lastUpdated: new Date(),
        });
        
        console.log('[DeviceService] ✅ New device registered successfully');
        return newDevice;
      }
    } catch (error) {
      console.error('[DeviceService] Error in registerOrUpdateDevice:', error);
      throw error;
    }
  }


  async getDeviceByDeviceId(deviceId: string) {
    return await this.deviceModel.findOne({ deviceId });
  }

  async getDeviceByGuestId(guestId: string) {
    return await this.deviceModel.findOne({ guestId });
  }

  // Add method to find by either deviceId or guestId (since they can be the same)
  async getDeviceByDeviceIdOrGuestId(id: string) {
    // First try to find by deviceId
    let device = await this.deviceModel.findOne({ deviceId: id }).exec();
    
    // If not found, try to find by guestId
    if (!device) {
      device = await this.deviceModel.findOne({ guestId: id }).exec();
    }
    
    return device;
  }

  async getAllDevices(take: number = 10, skip: number = 0) {
    try {
      console.log(`[DeviceService] Fetching devices with take=${take}, skip=${skip}`);
      
      // Get devices with pagination, sorted by lastUpdated (newest first)
      const devices = await this.deviceModel
        .find()
        .sort({ lastUpdated: -1 })
        .skip(skip)
        .limit(take)
        .exec();
      
      console.log(`[DeviceService] Found ${devices.length} devices`);
      return devices;
    } catch (error) {
      console.error('[DeviceService] Error fetching devices:', error);
      throw error;
    }
  }

  async updateCallStart(deviceId: string, guestId: string) {
    await this.deviceModel.findOneAndUpdate(
      { deviceId, guestId },
      { lastCallStart: new Date() }
    );
  }

  async updateCallEnd(deviceId: string, guestId: string) {
    await this.deviceModel.findOneAndUpdate(
      { deviceId, guestId },
      { lastCallEnd: new Date() }
    );
  }

  async deleteDevice(deviceId: string) {
    await this.deviceModel.deleteOne({ deviceId });
  }
}
