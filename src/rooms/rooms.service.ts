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
    public readonly callHistoryModel: Model<CallHistory>, // Change from private to public
    @InjectModel('Device') private readonly deviceModel: Model<any>,
  ) {}

  async createRoom(roomName: string): Promise<any> {
    return this.twilioService.createRoom(roomName);
  }

  async recordCallStart({ callId, guestId, operatorId, guestDeviceType }: { callId: string, guestId: string, operatorId: string, guestDeviceType?: string }) {
    try {
      console.log('[RoomsService] recordCallStart - Database connection state:', this.callHistoryModel.db.readyState);
      console.log('[RoomsService] recordCallStart - Input data:', { callId, guestId, operatorId, guestDeviceType });
      
      const exists = await this.callHistoryModel.findOne({ callId });
      console.log('[RoomsService] recordCallStart - Existing record check:', !!exists);
      
      if (!exists) {
        // Get FCM token from saved guest info or device lookup
        let fcmToken = '';
        let deviceType = guestDeviceType || '';
        
        // First try to get from saved guest FCM map
        const guestInfo = guestFcmMap[callId] || {};
        if (guestInfo.fcmToken) {
          fcmToken = guestInfo.fcmToken;
          deviceType = guestInfo.deviceType || deviceType;
          console.log('[RoomsService] recordCallStart - Using FCM from guest map');
        } else {
          // Fallback: lookup device by guestId to get FCM token
          try {
            console.log('[RoomsService] recordCallStart - Looking up device by deviceId:', guestId);
            const device = await this.getDeviceByDeviceId(guestId);
            if (device?.fcmToken) {
              fcmToken = device.fcmToken;
              deviceType = device.deviceType || deviceType;
              console.log('[RoomsService] recordCallStart - Using FCM from device lookup');
            }
          } catch (e) {
            console.warn('[RoomsService] Could not lookup device for FCM token:', e.message);
          }
        }
        
        const callData = {
          callId,
          guestId, // Store the device string ID directly
          operatorId,
          startedAt: new Date().toISOString(),
          status: 'Connected',
          guestDeviceType: deviceType,
          guestFcmToken: fcmToken,
        };
        
        console.log('[RoomsService] recordCallStart - About to save call data:', callData);
        
        const call = new this.callHistoryModel(callData);
        const savedCall = await call.save();
        
        console.log('✅ [RoomsService] recordCallStart - Call saved successfully:', {
          _id: savedCall._id,
          callId: savedCall.callId,
          guestId: savedCall.guestId,
          hasFcmToken: !!(savedCall.guestFcmToken)
        });
        
      } else {
        console.log('[RoomsService] recordCallStart - Call already exists, skipping');
      }
    } catch (error) {
      console.error('[RoomsService] recordCallStart - ERROR:', error);
      throw error;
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
    try {
      console.log('[RoomsService] getCallHistory - Database connection state:', this.callHistoryModel.db.readyState);
      console.log('[RoomsService] getCallHistory - Database name:', this.callHistoryModel.db.name);
      console.log('[RoomsService] getCallHistory - Collection name:', this.callHistoryModel.collection.name);
      
      // First, let's count total documents
      const totalCount = await this.callHistoryModel.countDocuments();
      console.log('[RoomsService] getCallHistory - Total documents in collection:', totalCount);
      
      const results = await this.callHistoryModel.find({ deleted: { $ne: true } })
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(take)
        .exec();
      
      console.log('[RoomsService] getCallHistory - Query results count:', results.length);
      console.log('[RoomsService] getCallHistory - First result sample:', results[0] ? {
        _id: results[0]._id,
        callId: results[0].callId,
        guestId: results[0].guestId
      } : 'No results');
      
      // Convert mongoose documents to plain objects with proper typing
      const mapped = results.map(item => ({
        _id: (item._id as any).toString(),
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
      
      console.log('[RoomsService] getCallHistory - Mapped results count:', mapped.length);
      return mapped;
    } catch (error) {
      console.error('[RoomsService] getCallHistory - ERROR:', error);
      throw error;
    }
  }

  async notifyGuestCallDeclined(callId: string) {
    // Implementation for declining calls
  }

  async getDeviceByDeviceId(deviceId: string) {
    try {
      console.log('[RoomsService] getDeviceByDeviceId - Looking up device:', deviceId);
      const device = await this.deviceModel.findOne({ deviceId });
      console.log('[RoomsService] getDeviceByDeviceId - Result:', device ? 'found' : 'not found');
      return device;
    } catch (error) {
      console.error('[RoomsService] getDeviceByDeviceId - ERROR:', error);
      throw error;
    }
  }

  async getDeviceById(id: string) {
    try {
      console.log('[RoomsService] getDeviceById - Looking up device by ID:', id);
      // Try deviceId first, then guestId
      let device = await this.deviceModel.findOne({ deviceId: id });
      if (!device) {
        device = await this.deviceModel.findOne({ guestId: id });
      }
      console.log('[RoomsService] getDeviceById - Result:', device ? 'found' : 'not found');
      return device;
    } catch (error) {
      console.error('[RoomsService] getDeviceById - ERROR:', error);
      throw error;
    }
  }
}


