import { Schema } from 'mongoose';

export const CallHistorySchema = new Schema({
  callId: { type: String, required: true, unique: true, index: true },
  guestId: { type: String, required: true },
  deviceId: { type: String }, // <-- Added deviceId field
  operatorId: { type: String },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date },
  status: { type: String },
  guestDeviceType: { type: String },
  guestFcmToken: { type: String },
  code_confirmed: { type: String, default: '' },
  deleted: { type: Boolean, default: false },
});
