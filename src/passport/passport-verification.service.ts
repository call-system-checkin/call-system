import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PassportVerification } from './schema/passport-verification.schema';
import { CreatePassportVerificationDto } from './dto/create-passport-verification.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class PassportVerificationService {
  constructor(
    @InjectModel(PassportVerification.name)
    private passportVerificationModel: Model<PassportVerification>,
  ) {}

  async createPassportVerification(createVerificationDto: CreatePassportVerificationDto) {
    try {
      // Generate unique verification ID
      const verificationId = `pv_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      // Save images to file system
      const passportImageUrl = await this.saveImage(
        createVerificationDto.passportImageBase64,
        verificationId,
        'passport'
      );

      const selfieImageUrl = await this.saveImage(
        createVerificationDto.selfieImageBase64,
        verificationId,
        'selfie'
      );

      // Create verification record
      const verification = new this.passportVerificationModel({
        verificationId,
        guestId: createVerificationDto.guestId,
        confirmationCode: createVerificationDto.confirmationCode,
        passportImageBase64: createVerificationDto.passportImageBase64,
        passportImageUrl,
        selfieImageBase64: createVerificationDto.selfieImageBase64,
        selfieImageUrl,
        passportInfo: createVerificationDto.passportInfo || {},
        timestamp: new Date(createVerificationDto.timestamp),
        status: 'pending',
      });

      const savedVerification = await verification.save();

      return {
        success: true,
        message: 'Passport verification created successfully',
        verificationId: savedVerification.verificationId,
        passportImageUrl: savedVerification.passportImageUrl,
        selfieImageUrl: savedVerification.selfieImageUrl,
      };
    } catch (error) {
      console.error('Error creating passport verification:', error);
      return {
        success: false,
        message: 'Failed to create passport verification',
        error: error.message,
      };
    }
  }

  async getVerificationByConfirmationCode(confirmationCode: string) {
    try {
      const verification = await this.passportVerificationModel
        .findOne({ confirmationCode })
        .select('-passportImageBase64 -selfieImageBase64') // Exclude base64 for performance
        .exec();

      if (!verification) {
        throw new NotFoundException('Passport verification not found');
      }

      return {
        success: true,
        verification,
      };
    } catch (error) {
      console.error('Error fetching verification:', error);
      return {
        success: false,
        message: 'Failed to fetch verification',
        error: error.message,
      };
    }
  }

  async getVerificationsByGuest(guestId: string) {
    try {
      const verifications = await this.passportVerificationModel
        .find({ guestId })
        .select('-passportImageBase64 -selfieImageBase64')
        .sort({ timestamp: -1 })
        .exec();

      return {
        success: true,
        verifications,
        count: verifications.length,
      };
    } catch (error) {
      console.error('Error fetching verifications:', error);
      return {
        success: false,
        message: 'Failed to fetch verifications',
        error: error.message,
      };
    }
  }

  async updateVerificationStatus(
    verificationId: string,
    status: string,
    verifiedBy?: string,
    notes?: string
  ) {
    try {
      const updateData: any = {
        status,
        updatedAt: new Date(),
      };

      if (verifiedBy) updateData.verifiedBy = verifiedBy;
      if (notes) updateData.verificationNotes = notes;

      const verification = await this.passportVerificationModel.findOneAndUpdate(
        { verificationId },
        updateData,
        { new: true }
      );

      if (!verification) {
        throw new NotFoundException('Passport verification not found');
      }

      return {
        success: true,
        message: 'Verification status updated successfully',
        verification,
      };
    } catch (error) {
      console.error('Error updating verification status:', error);
      return {
        success: false,
        message: 'Failed to update verification status',
        error: error.message,
      };
    }
  }

  private async saveImage(base64Data: string, verificationId: string, type: 'passport' | 'selfie'): Promise<string> {
    try {
      // Extract the image data from base64 string
      const base64Image = base64Data.split(';base64,').pop();
      if (!base64Image) {
        throw new Error('Invalid base64 format');
      }

      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(process.cwd(), 'uploads', 'passport-verification');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      // Generate file name and path
      const fileName = `${verificationId}_${type}.jpg`;
      const filePath = path.join(uploadsDir, fileName);

      // Write image to file
      fs.writeFileSync(filePath, base64Image, { encoding: 'base64' });

      // Return URL path
      return `/uploads/passport-verification/${fileName}`;
    } catch (error) {
      console.error(`Error saving ${type} image:`, error);
      throw new Error(`Failed to save ${type} image`);
    }
  }

  async getVerificationStatistics() {
    try {
      const totalVerifications = await this.passportVerificationModel.countDocuments();
      const verifiedCount = await this.passportVerificationModel.countDocuments({
        status: 'verified'
      });
      const pendingCount = await this.passportVerificationModel.countDocuments({
        status: 'pending'
      });
      const rejectedCount = await this.passportVerificationModel.countDocuments({
        status: 'rejected'
      });
      const todayVerifications = await this.passportVerificationModel.countDocuments({
        timestamp: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(23, 59, 59, 999))
        }
      });

      return {
        success: true,
        statistics: {
          total: totalVerifications,
          verified: verifiedCount,
          pending: pendingCount,
          rejected: rejectedCount,
          today: todayVerifications,
          verificationRate: totalVerifications > 0 ? (verifiedCount / totalVerifications) * 100 : 0
        }
      };
    } catch (error) {
      console.error('Error getting verification statistics:', error);
      return {
        success: false,
        message: 'Failed to get verification statistics',
        error: error.message
      };
    }
  }
}