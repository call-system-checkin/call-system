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
    await this.operatorModel.findByIdAndUpdate(
      operatorId,
      { fcmToken },
      { new: true },
    ).exec();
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
}
