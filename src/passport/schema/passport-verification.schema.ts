import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class PassportVerification extends Document {
  @Prop({ required: true, unique: true })
  verificationId: string;

  @Prop({ required: true })
  guestId: string;

  @Prop({ required: true })
  confirmationCode: string;

  @Prop({ required: true })
  passportImageBase64: string;

  @Prop()
  passportImageUrl: string;

  @Prop({ required: true })
  selfieImageBase64: string;

  @Prop()
  selfieImageUrl: string;

  @Prop({ type: Object })
  passportInfo: {
    documentNumber?: string;
    fullName?: string;
    nationality?: string;
    dateOfBirth?: string;
    expiryDate?: string;
  };

  @Prop({ enum: ['pending', 'verified', 'rejected', 'expired'], default: 'pending' })
  status: string;

  @Prop({ enum: ['manual', 'automated'], default: 'manual' })
  verificationType: string;

  @Prop()
  verifiedBy: string; // Operator ID who verified

  @Prop()
  verificationNotes: string;

  @Prop({ required: true })
  timestamp: Date;

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;
}

export const PassportVerificationSchema = SchemaFactory.createForClass(PassportVerification);