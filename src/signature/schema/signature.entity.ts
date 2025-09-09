import { Schema } from "mongoose";

export const SignatureSchema = new Schema({
  confirmation_code: { type: String, maxlength: 64, required: true, index: true },
  signature_url: { type: String, maxlength: 500, required: true },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
}, {
  timestamps: true
});