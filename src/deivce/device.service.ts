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
    const device = await this.deviceModel.findOne({ deviceId, guestId });
    if (device) {
      device.deviceType = deviceType;
      device.fcmToken = fcmToken;
      device.lastUpdated = new Date();
      await device.save();
      return device;
    } else {
      return await this.deviceModel.create({
        deviceId,
        guestId,
        deviceType,
        fcmToken,
        lastUpdated: new Date(),
      });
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

  async getAllDevices() {
    return await this.deviceModel.find().exec();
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
