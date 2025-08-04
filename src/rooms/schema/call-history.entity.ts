import { Schema } from 'mongoose';

export const CallHistorySchema = new Schema({
  callId: { type: String, required: true, index: true },
  guestId: { type: String, required: true },
  operatorId: { type: String, required: true },
  startedAt: { type: String, required: true },
  endedAt: { type: String, default: null },
  status: { type: String, required: true },
  guestDeviceType: { type: String },
  guestFcmToken: { type: String },
  deleted: { type: Boolean, default: false },
});
