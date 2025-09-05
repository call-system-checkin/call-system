import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary.service';

@Injectable()
export class PassportService {
  constructor(
    @InjectModel('Passport') private passportModel: Model<any>,
    private readonly cloudinaryService: CloudinaryService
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
      if (!data) {
        throw new Error('No data provided for passport creation');
      }
      // Remove image handling from create - images will be uploaded separately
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

  async updatePassportImages(passportId: string, images: { passport_photo?: string, selfie_photo?: string }) {
    try {
      const updateData: any = {};
      
      if (images.passport_photo) {
        updateData.passport_photo = images.passport_photo;
      }
      
      if (images.selfie_photo) {
        updateData.selfie_photo = images.selfie_photo;
      }

      return await this.passportModel.findByIdAndUpdate(
        passportId,
        updateData,
        { new: true }
      );
    } catch (error) {
      console.error('[PassportService] Error updating passport images:', error);
      return null;
    }
  }

  async uploadPassportImagesByID(passportId: string, files: { passport_photo?: Buffer, selfie_photo?: Buffer }) {
    try {
      console.log('[PassportService] Looking for passport with _id:', passportId);
      
      const passport = await this.passportModel.findById(passportId);
      
      if (!passport) {
        console.log('[PassportService] Passport not found with _id:', passportId);
        throw new Error('Passport not found with provided passport_id');
      }

      console.log('[PassportService] Found passport:', { 
        _id: passport._id, 
        full_name: passport.full_name 
      });

      const images: { passport_photo?: string, selfie_photo?: string } = {};

      // Handle passport_photo
      if (files.passport_photo) {
        try {
          console.log('[PassportService] Starting Cloudinary upload for passport photo...');
          console.log('[PassportService] File size:', files.passport_photo.length, 'bytes');
          
          const result = await this.cloudinaryService.uploadBuffer(
            files.passport_photo,
            'passport_photos',
            'passport_' + passportId + '_' + Date.now()
          );
          
          console.log('[PassportService] Cloudinary upload result:', result);
          images.passport_photo = (result as { secure_url: string }).secure_url;
          console.log('[PassportService] Passport photo uploaded successfully:', images.passport_photo);
        } catch (cloudinaryError) {
          console.error('[PassportService] Cloudinary upload failed for passport photo:', cloudinaryError);
          throw new Error(`Cloudinary upload failed: ${cloudinaryError.message}`);
        }
      }

      // Handle selfie_photo
      if (files.selfie_photo) {
        try {
          console.log('[PassportService] Starting Cloudinary upload for selfie photo...');
          console.log('[PassportService] File size:', files.selfie_photo.length, 'bytes');
          
          const result = await this.cloudinaryService.uploadBuffer(
            files.selfie_photo,
            'selfie_photos',
            'selfie_' + passportId + '_' + Date.now()
          );
          
          console.log('[PassportService] Cloudinary upload result:', result);
          images.selfie_photo = (result as { secure_url: string }).secure_url;
          console.log('[PassportService] Selfie photo uploaded successfully:', images.selfie_photo);
        } catch (cloudinaryError) {
          console.error('[PassportService] Cloudinary upload failed for selfie photo:', cloudinaryError);
          throw new Error(`Cloudinary upload failed: ${cloudinaryError.message}`);
        }
      }

      // Update passport with image URLs using the passport ID
      console.log('[PassportService] Updating passport with images...');
      const updatedPassport = await this.updatePassportImages(passportId, images);
      console.log('[PassportService] Passport updated successfully');
      
      return updatedPassport;
    } catch (error) {
      console.error('[PassportService] Error uploading passport images by ID:', error);
      return null;
    }
  }
}
