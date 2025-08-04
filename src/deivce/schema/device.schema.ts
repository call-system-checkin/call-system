import { Schema } from 'mongoose';

export const DeviceSchema = new Schema({
  deviceId: { type: String, required: true, index: true },
  guestId: { type: String, required: false, index: true },
  deviceType: { type: String },
  fcmToken: { type: String, required: true },
  lastUpdated: { type: Date, default: Date.now },
  lastCallStart: { type: Date },
  lastCallEnd: { type: Date },
});
