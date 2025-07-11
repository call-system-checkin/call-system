import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Operator } from './schema/operators.schema';

@Injectable()
export class OperatorsService {
  constructor(
    @InjectModel(Operator.name) private operatorModel: Model<Operator>,
  ) {}

  async create(data: Partial<Operator>): Promise<Operator> {
    const newOperator = new this.operatorModel(data);
    return newOperator.save();
  }

  async findByEmail(email: string): Promise<Operator | null> {
    return this.operatorModel.findOne({ email }).exec();
  }

  async findOne(id: string): Promise<Operator | null> {
    return this.operatorModel.findById(id).exec();
  }

  async updateFcmToken(operatorId: string, fcmToken: string): Promise<void> {
    try {
      console.log(`🔄 Updating FCM token for operator ID: ${operatorId}`);
      await this.operatorModel.updateOne(
        { _id: operatorId },
        { $addToSet: { fcmTokens: fcmToken } }, // Add the token to the fcmTokens array
      );
      console.log(`✅ FCM token updated successfully for operator ID: ${operatorId}`);
    } catch (error) {
      console.error(`❌ Failed to update FCM token for operator ID: ${operatorId}`, error.message);
      throw new Error('Failed to update FCM token');
    }
  }

  async findAll(): Promise<Operator[]> {
    return this.operatorModel.find().exec();
  }

  async update(id: string, updateData: Partial<Operator>): Promise<Operator | null> {
    return this.operatorModel.findByIdAndUpdate(id, updateData, { new: true }).exec();
  }

  async delete(id: string): Promise<Operator | null> {
    return this.operatorModel.findByIdAndDelete(id).exec();
  }

  async findByParticipantSid(participantSid: string): Promise<Operator | null> {
    try {
      console.log(`🔍 Resolving operator for ParticipantSid: ${participantSid}`);
      return await this.operatorModel.findOne({ participantSid }).exec();
    } catch (error) {
      console.error(`❌ Error resolving operator for ParticipantSid: ${participantSid}`, error.message);
      return null;
    }
  }

  async resolveParticipantSidToOperatorId(participantSid: string): Promise<string | null> {
    try {
      console.log(`🔍 Resolving operator ID for ParticipantSid: ${participantSid}`);
      const operator: Operator | null = await this.operatorModel.findOne({ participantSid }).exec();
      return operator && operator._id ? operator._id.toString() : null;
    } catch (error) {
      console.error(`❌ Error resolving operator ID for ParticipantSid: ${participantSid}`, error.message);
      return null;
    }
  }
}
