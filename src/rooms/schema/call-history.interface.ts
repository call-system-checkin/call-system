import { Document } from 'mongoose';

export interface CallHistory extends Document {
  callId: string;
  guestId: string;
  deviceId?: string; // <-- Added deviceId field
  operatorId: string;
  startedAt: string;
  endedAt?: string;
  status: string;
  guestDeviceType?: string;
  guestFcmToken?: string;
  code_confirmed: string;
}
