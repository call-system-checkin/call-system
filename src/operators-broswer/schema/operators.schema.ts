import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class OperatorBrowser extends Document {
  
   @Prop({ type: Types.ObjectId, ref: 'Operator', required: true })
  operator_id: Types.ObjectId;

  @Prop({ required: true })
  browser_name: string;

  @Prop({ required: true })
  unique_id: string; // tablet or desktop identifier

  @Prop()
  fcm_token?: string;
}

export const OperatorBrowserSchema = SchemaFactory.createForClass(OperatorBrowser);