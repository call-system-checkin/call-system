import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class WebhookEvent extends Document {
  @Prop({ required: true })
  StatusCallbackEvent: string;

  @Prop()
  RoomSid?: string;

  @Prop()
  RoomName?: string;

  @Prop()
  ParticipantSid?: string;

  @Prop()
  ParticipantIdentity?: string;

  @Prop()
  language?: string;

  @Prop()
  timestamp?: string;

  @Prop({ type: Object })
  rawData: any; // Store the complete webhook payload
}

export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);
