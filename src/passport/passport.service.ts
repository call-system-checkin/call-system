import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class PassportService {
  constructor(
    @InjectModel('Passport') private passportModel: Model<any>
  ) {}

  async searchPassportById(id: string) {
    try {
      return await this.passportModel.findOne({ id }).exec();
    } catch (error) {
      console.error('[PassportService] Error searching passport:', error);
      return null;
    }
  }

  async createPassport(data: any) {
    try {
      return await this.passportModel.create(data);
    } catch (error) {
      console.error('[PassportService] Error creating passport:', error);
      return null;
    }
  }

  async getAllPassports() {
    try {
      return await this.passportModel.find().exec();
    } catch (error) {
      console.error('[PassportService] Error fetching passports:', error);
      return [];
    }
  }

  async searchByName(name: string) {
    try {
      return await this.passportModel.find({
        full_name: { $regex: name, $options: 'i' }
      }).exec();
    } catch (error) {
      console.error('[PassportService] Error searching by name:', error);
      return [];
    }
  }

  async searchByCountry(country: string) {
    try {
      return await this.passportModel.find({ country }).exec();
    } catch (error) {
      console.error('[PassportService] Error searching by country:', error);
      return [];
    }
  }

  async createOrUpdatePassport(passportData: any) {
    try {
      const existingPassport = await this.passportModel.findOne({ id: passportData.id });
      
      if (existingPassport) {
        return await this.passportModel.findOneAndUpdate(
          { id: passportData.id },
          passportData,
          { new: true }
        );
      } else {
        return await this.passportModel.create(passportData);
      }
    } catch (error) {
      console.error('[PassportService] Error creating/updating passport:', error);
      throw new HttpException('Error creating/updating passport', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getPassportById(id: string) {
    return await this.passportModel.findById(id).exec();
  }

  async updatePassport(id: string, update: any) {
    return await this.passportModel.findByIdAndUpdate(id, update, { new: true }).exec();
  }

  async deletePassport(id: string) {
    const result = await this.passportModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}
