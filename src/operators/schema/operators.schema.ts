import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Operator extends Document {
  
  @Prop({ required: true })
  full_name: string;

  @Prop({ unique: true, required: true })
  email: string;

  @Prop({ required: true })
  login_password: string; // Store hashed password

  @Prop()
  google_id?: string; // For Google OAuth integration

  @Prop({ type: [String], default: [] }) // Add fcmTokens array
  fcmTokens: string[];
}

export const OperatorSchema = SchemaFactory.createForClass(Operator);