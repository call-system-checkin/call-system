import { Schema } from 'mongoose';

export const RegisteredDeviceSchema = new Schema({
  device_token: { type: String, required: true, unique: true, index: true },
  device_name: { type: String, required: true },
  registered_by: { type: String, required: true },
  is_active: { type: Boolean, default: true },
  created_at: { type: Date, default: Date.now },
  last_accessed: { type: Date },
  access_count: { type: Number, default: 0 },
  encrypted_payload: { type: String, required: true },
  revoked_at: { type: Date, default: null },
  revoked_by: { type: String, default: null }
});