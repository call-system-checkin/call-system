import { Schema } from "mongoose";

export const PassportSchema = new Schema({
  confirmation_code: { type: String, maxlength: 64, required: true, index: true },
  email: { type: String, maxlength: 128, default: null },
  full_name: { type: String, maxlength: 128, required: true },
  gender: { type: String, enum: ['male', 'female', 'other', 'Male', 'Female', 'Other', 'm', 'f'], required: true },
  age: { type: Number, required: true },
  phone_number: { type: String, maxlength: 50, default: null },
  occupation: { type: String, maxlength: 128, required: true },
  passport_no: { type: String, maxlength: 128, default: null, index: true },
  country: { type: String, maxlength: 128, required: true },
  address: { type: String, maxlength: 2048, required: true },
  previous_stay_location: { type: String, maxlength: 250, default: null },
  next_stay_location: { type: String, maxlength: 250, default: null },
  passport_photo: { type: String, maxlength: 250, default: null },
  selfie_photo: { type: String, maxlength: 250, default: null },
  images_updated_at: { type: Date, default: null }
}, {
  timestamps: true
});