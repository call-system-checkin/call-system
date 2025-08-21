import { Document } from 'mongoose';

export interface CallHistory extends Document {
  callId: string;
  guestId: string;
  operatorId: string;
  startedAt: string;
  endedAt?: string;
  status: string;
  guestDeviceType?: string;
  guestFcmToken?: string;
  code_confirmed: string;
}
