import { Injectable, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TwilioService } from '../service/twilio/twilio.service';
import { CallHistory } from './schema/call-history.interface';

// In-memory store for demo; replace with DB in production
const guestFcmMap: Record<string, { guestId: string, fcmToken: string, deviceType?: string }> = {};

@Injectable()
export class RoomsService {
  constructor(
    private readonly twilioService: TwilioService,
    @InjectModel('CallHistory')
    private readonly callHistoryModel: Model<CallHistory>,
    @InjectModel('Device') private readonly deviceModel: Model<any>,
  ) {}

  async createRoom(roomName: string): Promise<any> {
    return this.twilioService.createRoom(roomName);
  }

  async recordCallStart({ callId, guestId, operatorId, guestDeviceType }: { callId: string, guestId: string, operatorId: string, guestDeviceType?: string }) {
    const exists = await this.callHistoryModel.findOne({ callId });
    if (!exists) {
      const guestInfo = guestFcmMap[callId] || {};
      console.log(`[RoomsService] recordCallStart - guestFcmMap[${callId}]:`, guestInfo);
      console.log(`[RoomsService] recordCallStart - session guestId: ${guestId}`);
      
      // Use the original device string ID from guestFcmMap, not the MongoDB _id
      const deviceStringId = guestInfo.guestId || '';
      
      const call = new this.callHistoryModel({
        callId,
        guestId: deviceStringId, // Store the device string ID, not MongoDB _id
        operatorId,
        startedAt: new Date().toISOString(),
        status: 'Connected',
        guestDeviceType: guestDeviceType || guestInfo.deviceType || '',
        guestFcmToken: guestInfo.fcmToken || '',
      });
      await call.save();
      console.log('✅ [RoomsService] Recorded call start with device string guestId:', call.guestId);
    }
  }

  generateAccessToken(identity: string, roomName: string): string {
    return this.twilioService.generateAccessToken(identity, roomName);
  }

  async saveGuestFcmToken({ callId, guestId, fcmToken, deviceType }: { callId: string, guestId: string, fcmToken: string, deviceType?: string }) {
    guestFcmMap[callId] = { guestId, fcmToken, deviceType };
    console.log('✅ [RoomsService] Saved guest FCM token for call:', callId, guestFcmMap[callId]);
  }

  async checkOperatorAvailability(event: { operatorId: string; roomName: string; language: string; callId?: string }) {
    return this.twilioService.checkOperatorAvailability(event);
  }

  async notifyGuestCallBack({
    callId,
    fcmToken,
    deviceType,
    guestId,
    roomName,
    guestToken,
    guestIdentity,
  }: {
    callId: string;
    fcmToken: string;
    deviceType?: string;
    guestId: string;
    roomName: string;
    guestToken: string;
    guestIdentity: string;
  }) {
    // Try to ensure the Twilio room exists, but continue with FCM even if it fails
    try {
      const roomResult = await this.createRoom(roomName);
      console.log(`[RoomsService] Room creation result:`, roomResult);
    } catch (err: any) {
      console.warn(`[RoomsService] Room creation failed but continuing with call-back notification:`, err.message);
      // Don't fail the entire process if room creation fails
    }

    const payload = {
      notification: {
        title: 'Operator Call Back',
        body: 'An operator is inviting you to join a call.',
      },
      data: {
        type: 'CALL_BACK',
        callId,
        roomName,
        guestToken,
        guestIdentity,
        deviceType: deviceType || '',
        guestId,
      },
      token: fcmToken,
    };
    
    await this.twilioService.sendFcmMessage(payload);
    console.log('✅ [RoomsService] Sent CALL_BACK FCM to guest:', fcmToken, 'room:', roomName);
  }

  private async findGuestFcmTokenByCallId(callId: string): Promise<string | null> {
    return guestFcmMap[callId]?.fcmToken || null;
  }

  async getGuestInfoByCallId(callId: string) {
    const info = guestFcmMap[callId];
    if (!info) return null;
    return {
      guestId: info.guestId,
      fcmToken: info.fcmToken,
      deviceType: info.deviceType,
    };
  }

  async recordCallEnd(callId: string) {
    const call = await this.callHistoryModel.findOne({ callId });
    if (call) {
      call.endedAt = new Date().toISOString();
      call.status = 'Ended';
      await call.save();
    }
  }

  async softDeleteHistory(id: string) {
    await this.callHistoryModel.findByIdAndUpdate(id, { deleted: true });
  }

  async hardDeleteHistory(id: string) {
    await this.callHistoryModel.findByIdAndDelete(id);
  }

  async getCallHistory(take = 10, skip = 0) {
    const results = await this.callHistoryModel.find({ deleted: { $ne: true } })
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(take)
      .exec();
    
    // Convert mongoose documents to plain objects with proper typing
    return results.map(item => ({
      _id: (item._id as any).toString(), // Cast to any then toString()
      callId: item.callId,
      guestId: item.guestId,
      operatorId: item.operatorId,
      startedAt: item.startedAt,
      endedAt: item.endedAt,
      status: item.status,
      guestDeviceType: item.guestDeviceType,
      guestFcmToken: item.guestFcmToken,
      deleted: (item as any).deleted ?? false
    }));
  }

  async notifyGuestCallDeclined(callId: string) {
    // Implementation for declining calls
  }

  async getDeviceByDeviceId(deviceId: string) {
    return this.deviceModel.findOne({ deviceId });
  }

  async getDeviceById(deviceStringId: string) {
    try {
      // Since we're storing device string IDs in history, lookup by deviceId field, not _id
      const device = await this.deviceModel.findOne({ deviceId: deviceStringId });
      console.log(`[RoomsService] getDeviceByDeviceStringId(${deviceStringId}):`, {
        found: !!device,
        deviceId: device?.deviceId,
        hasFcmToken: !!(device?.fcmToken)
      });
      return device;
    } catch (error) {
      console.error(`[RoomsService] Error getting device by deviceId ${deviceStringId}:`, error.message);
      return null;
    }
  }
}


