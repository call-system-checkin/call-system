import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Room extends Document {
  @Prop({ required: true, unique: true })
  twilio_room_id: string; // Twilio room identifier

  @Prop({ required: true })
  twilio_room_name: string; // Human readable room name

  @Prop({ type: Types.ObjectId, ref: 'OperatorBrowser' })
  tablet_id?: Types.ObjectId; // Reference to tablet/browser

  @Prop({ type: Date })
  guest_join_at?: Date; // When guest joined

  @Prop({ type: Date })
  operator_join_at?: Date; // When operator joined

  @Prop({ type: Date })
  video_finished_at?: Date; // When video call ended

  @Prop({ 
    type: String,
    enum: ['waiting', 'active', 'ended', 'cancelled'],
    default: 'waiting'
  })
  status: string;

  @Prop({ type: Number, default: 0 })
  call_duration: number; // Duration in minutes/seconds

  @Prop({ type: Number, default: 0 })
  waiting_duration: number; // How long guest waited
  guestId: any;
  operatorId: any;

}

export const RoomSchema = SchemaFactory.createForClass(Room);