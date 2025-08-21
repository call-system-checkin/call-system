import { Schema } from 'mongoose';

export const ReservationSchema = new Schema({
  reservation_date: { type: Date, default: Date.now },
  code_confirmed: { type: String, maxlength: 64, required: true, unique: true, index: true },
  reference: { type: String, maxlength: 30, required: true },
  guest_name: { type: String, maxlength: 128, required: true },
  guest_phone: { type: String, maxlength: 32, required: true },
  guest_email: { type: String, maxlength: 64, required: true },
  check_in_date: { type: String, required: true },
  check_out_date: { type: String, required: true },
  signature_url: { type: String, maxlength: 250, default: null },
  passport_approved: { type: Boolean, default: false },
  number_of_guests: { type: Number, required: true },
  label_number_of_guests: { type: String, maxlength: 100, required: true },
  listing_id: { type: Schema.Types.ObjectId, ref: 'Listing', default: null },
  passport_ids: [{ type: Schema.Types.ObjectId, ref: 'Passport' }],
  status: { type: String, enum: ['Confirmed', 'Cancelled', 'Deleted'], default: 'Confirmed' },
});
