import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class DigitalSignature extends Document {
  @Prop({ required: true, unique: true })
  signatureId: string;

  @Prop({ required: true })
  guestId: string;

  @Prop({ required: true })
  confirmationCode: string;

  @Prop({ required: true })
  signatureBase64: string;

  @Prop()
  signatureUrl: string;

  @Prop({ required: true })
  agreementAccepted: boolean;

  @Prop({ type: Object })
  deviceInfo: {
    userAgent?: string;
    deviceType?: string;
    ipAddress?: string;
    screenResolution?: string;
    timestamp?: string;
  };

  @Prop({ required: true })
  timestamp: Date;

  @Prop({ enum: ['pending', 'completed', 'expired'], default: 'pending' })
  status: string;

  @Prop()
  ipAddress: string;

  @Prop()
  userAgent: string;

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;
}

export const DigitalSignatureSchema = SchemaFactory.createForClass(DigitalSignature);