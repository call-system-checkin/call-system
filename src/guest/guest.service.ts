import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Guest } from './schema/guest.schema';

@Injectable()
export class GuestService {
  constructor(
    @InjectModel(Guest.name) private guestModel: Model<Guest>,
  ) {}

  async create(guestData: Partial<Guest>) {
    const guest = new this.guestModel(guestData);
    return guest.save();
  }

  async findByEmail(email: string): Promise<Guest | null> {
    return this.guestModel.findOne({ email }).exec();
  }

  async findOne(id: string): Promise<Guest | null> {
    return this.guestModel.findById(id).exec();
  }

  async findOrCreate(guestData: { name: string; language?: string }) {
    let guest = await this.guestModel.findOne({ name: guestData.name }).exec();
    if (!guest) {
      guest = await this.create(guestData);
    }
    return guest;
  }

  async findAll(): Promise<Guest[]> {
    return this.guestModel.find().exec();
  }

  async update(id: string, updateData: Partial<Guest>): Promise<Guest | null> {
    return this.guestModel.findByIdAndUpdate(id, updateData, { new: true }).exec();
  }

  async updateFcmToken(guestId: string, fcmToken: string) {
    await this.update(guestId, { fcmToken });
  }

  async delete(id: string): Promise<Guest | null> {
    return this.guestModel.findByIdAndDelete(id).exec();
  }
}
