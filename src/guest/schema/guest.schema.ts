import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Guest extends Document {
  @Prop({ required: true })
  name: string;

  @Prop()
  email?: string; // optional, if guests can provide it

  @Prop()
  password?: string; // hashed password for authenticated guests

  @Prop()
  phone?: string; // optional, for phone-based guests

  @Prop()
  language?: string; // for operator matching

  @Prop()
  deviceId?: string; // for push notification/device tracking

  @Prop()
  fcmToken?: string; // for push notifications

  @Prop()
  deviceType?: string; // platform info (web/mobile)

  @Prop()
  passportInfoId?: string; // reference to passport info (if needed)

  @Prop()
  currentRoomId?: string; // reference to active room/session

  @Prop({ default: false })
  isActive: boolean; // is guest currently in a session/call

  // Add any additional fields as required
}

export const GuestSchema = SchemaFactory.createForClass(Guest);