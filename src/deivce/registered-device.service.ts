import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class RegisteredDeviceService {

  constructor(
    @InjectModel('RegisteredDevice')
    private readonly registeredDeviceModel: Model<any>,
  ) {}

  async createRegisteredDevice(deviceData: {
    device_token: string;
    device_name: string;
    device_id: string;
    building_id: string;
    building_name: string;
    encrypted_payload: string;
  }) {
    try {
      const registeredDevice = await this.registeredDeviceModel.create({
        ...deviceData,
        is_active: true,
        created_at: new Date(),
        access_count: 0
      });
      return registeredDevice;
    } catch (error) {
      console.error('[RegisteredDeviceService] Error creating registered device:', error);
      throw error;
    }
  }

  async getAllRegisteredDevices(take: number = 10, skip: number = 0) {
    try {
      console.log(`[RegisteredDeviceService] Fetching devices with take=${take}, skip=${skip}`);
      
      // Get devices with pagination, sorted by created_at (newest first)
      const devices = await this.registeredDeviceModel
        .find({ is_active: true })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(take)
        .select('-encrypted_payload') // Don't expose encrypted payload in listings
        .exec();
      
      // Get total count for pagination
      const total = await this.registeredDeviceModel
        .countDocuments({ is_active: true })
        .exec();
      
      console.log(`[RegisteredDeviceService] Found ${devices.length} devices, total: ${total}`);
      
      return { devices, total };
    } catch (error) {
      console.error('[RegisteredDeviceService] Error fetching registered devices:', error);
      throw error;
    }
  }

  async getRegisteredDeviceByToken(deviceToken: string) {
    try {
      return await this.registeredDeviceModel
        .findOne({ device_token: deviceToken })
        .exec();
    } catch (error) {
      console.error('[RegisteredDeviceService] Error fetching registered device by token:', error);
      return null;
    }
  }

  async revokeRegisteredDevice(deviceToken: string, deviceId: string) {
    try {
      const result = await this.registeredDeviceModel.updateOne(
        { device_token: deviceToken },
        { 
          is_active: false, 
          revoked_at: new Date(),
          revoked_by: deviceId
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('[RegisteredDeviceService] Error revoking registered device:', error);
      throw error;
    }
  }

  async trackDeviceAccess(deviceToken: string) {
    try {
      await this.registeredDeviceModel.updateOne(
        { device_token: deviceToken },
        { 
          last_accessed: new Date(),
          $inc: { access_count: 1 }
        }
      );
    } catch (error) {
      console.error('[RegisteredDeviceService] Error tracking device access:', error);
      // Don't throw error as this is just tracking
    }
  }

  async getDeviceAccessHistory(deviceToken?: string) {
    try {
      const query = deviceToken ? { device_token: deviceToken } : {};
      return await this.registeredDeviceModel
        .find(query)
        .sort({ last_accessed: -1 })
        .select('device_token device_name last_accessed access_count is_active created_at')
        .exec();
    } catch (error) {
      console.error('[RegisteredDeviceService] Error fetching device access history:', error);
      throw error;
    }
  }

  async reactivateDevice(deviceToken: string, deviceId: string) {
    try {
      const result = await this.registeredDeviceModel.updateOne(
        { device_token: deviceToken },
        { 
          is_active: true, 
          revoked_at: null,
          revoked_by: null,
          reactivated_by: deviceId,
          reactivated_at: new Date()
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('[RegisteredDeviceService] Error reactivating device:', error);
      throw error;
    }
  }

  async updateDeviceName(deviceToken: string, newName: string, deviceId: string) {
    try {
      const result = await this.registeredDeviceModel.updateOne(
        { device_token: deviceToken },
        { 
          device_name: newName,
          updated_by: deviceId,
          updated_at: new Date()
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('[RegisteredDeviceService] Error updating device name:', error);
      throw error;
    }
  }

  async getDeviceStats() {
    try {
      const stats = await this.registeredDeviceModel.aggregate([
        {
          $group: {
            _id: null,
            total_devices: { $sum: 1 },
            active_devices: { 
              $sum: { $cond: [{ $eq: ['$is_active', true] }, 1, 0] } 
            },
            revoked_devices: { 
              $sum: { $cond: [{ $eq: ['$is_active', false] }, 1, 0] } 
            },
            total_access_count: { $sum: '$access_count' },
            avg_access_per_device: { $avg: '$access_count' }
          }
        }
      ]);
      
      return stats[0] || {
        total_devices: 0,
        active_devices: 0,
        revoked_devices: 0,
        total_access_count: 0,
        avg_access_per_device: 0
      };
    } catch (error) {
      console.error('[RegisteredDeviceService] Error fetching device stats:', error);
      throw error;
    }
  }
}