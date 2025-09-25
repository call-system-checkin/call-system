import { Schema } from "mongoose";

export const ListingSchema = new Schema({
    apartment_name: { type: String, maxlength: 512, required: true, index: true },
    room_num: { type: String, maxlength: 256, default: null, index: true },
    door_code: { type: String, maxlength: 256, default: null },
    passport_option: { type: String, enum: ['strict', 'optional', 'light strict'], default: 'optional' },
    need_passport_for_japanese: { type: Boolean, default: false },
    allowed_representatives: { type: [String], default: [] },
    passport_required_fields: {
        full_name: { type: Boolean, default: false },
        gender: { type: Boolean, default: false },
        age: { type: Boolean, default: false },
        occupation: { type: Boolean, default: false },
        passport_no: { type: Boolean, default: false },
        country: { type: Boolean, default: false },
        address: { type: Boolean, default: false }
    },
    allowed_video_call: { type: Boolean, default: true },
});
