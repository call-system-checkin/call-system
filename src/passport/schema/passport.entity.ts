import { Schema } from "mongoose";

export const PassportSchema = new Schema({
  code_confirmed: { type: String, maxlength: 64, required: true, index: true }, // link to reservation
  full_name: { type: String, maxlength: 128, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
  occupation: { type: String, maxlength: 128, required: true },
  age: { type: Number, required: true },
  phone_number: { type: String, maxlength: 50, default: null },
  passport_no: { type: String, maxlength: 128, default: null, index: true },
  country: { type: String, maxlength: 128, required: true },
  address: { type: String, maxlength: 2048, required: true },
  previous_stay_location: { type: String, maxlength: 250, default: null },
  next_stay_location: { type: String, maxlength: 250, default: null },
  passport_url: { type: String, maxlength: 250, default: null },
  selfie_photo: { type: String, maxlength: 250, default: null },
});