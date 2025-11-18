import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DigitalSignature } from './schema/digital-signature.schema';
import { CreateDigitalSignatureDto } from './dto/create-digital-signature.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class DigitalSignatureService {
  constructor(
    @InjectModel(DigitalSignature.name)
    private digitalSignatureModel: Model<DigitalSignature>,
  ) {}

  async createDigitalSignature(createSignatureDto: CreateDigitalSignatureDto) {
    try {
      // Generate unique signature ID
      const signatureId = `sig_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

      // Save signature image to file system
      const signatureUrl = await this.saveSignatureImage(
        createSignatureDto.signatureBase64,
        signatureId
      );

      // Create signature record
      const signature = new this.digitalSignatureModel({
        signatureId,
        guestId: createSignatureDto.guestId,
        confirmationCode: createSignatureDto.confirmationCode,
        signatureBase64: createSignatureDto.signatureBase64,
        signatureUrl,
        agreementAccepted: createSignatureDto.agreementAccepted,
        deviceInfo: createSignatureDto.deviceInfo || {},
        timestamp: new Date(createSignatureDto.timestamp),
        status: 'completed',
      });

      const savedSignature = await signature.save();

      return {
        success: true,
        message: 'Digital signature created successfully',
        signatureId: savedSignature.signatureId,
        signatureUrl: savedSignature.signatureUrl,
      };
    } catch (error) {
      console.error('Error creating digital signature:', error);
      return {
        success: false,
        message: 'Failed to create digital signature',
        error: error.message,
      };
    }
  }

  async getSignatureByConfirmationCode(confirmationCode: string) {
    try {
      const signature = await this.digitalSignatureModel
        .findOne({ confirmationCode })
        .select('-signatureBase64') // Exclude base64 for performance
        .exec();

      if (!signature) {
        throw new NotFoundException('Digital signature not found');
      }

      return {
        success: true,
        signature,
      };
    } catch (error) {
      console.error('Error fetching signature:', error);
      return {
        success: false,
        message: 'Failed to fetch signature',
        error: error.message,
      };
    }
  }

  async getSignaturesByGuest(guestId: string) {
    try {
      const signatures = await this.digitalSignatureModel
        .find({ guestId })
        .select('-signatureBase64')
        .sort({ timestamp: -1 })
        .exec();

      return {
        success: true,
        signatures,
        count: signatures.length,
      };
    } catch (error) {
      console.error('Error fetching signatures:', error);
      return {
        success: false,
        message: 'Failed to fetch signatures',
        error: error.message,
      };
    }
  }

  async updateSignatureStatus(signatureId: string, status: string) {
    try {
      const signature = await this.digitalSignatureModel.findOneAndUpdate(
        { signatureId },
        { status, updatedAt: new Date() },
        { new: true }
      );

      if (!signature) {
        throw new NotFoundException('Digital signature not found');
      }

      return {
        success: true,
        message: 'Signature status updated successfully',
        signature,
      };
    } catch (error) {
      console.error('Error updating signature status:', error);
      return {
        success: false,
        message: 'Failed to update signature status',
        error: error.message,
      };
    }
  }

  private async saveSignatureImage(base64Data: string, signatureId: string): Promise<string> {
    try {
      // Extract the image data from base64 string
      const base64Image = base64Data.split(';base64,').pop();
      if (!base64Image) {
        throw new Error('Invalid base64 format');
      }

      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(process.cwd(), 'uploads', 'signatures');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      // Generate file name and path
      const fileName = `${signatureId}.png`;
      const filePath = path.join(uploadsDir, fileName);

      // Write image to file
      fs.writeFileSync(filePath, base64Image, { encoding: 'base64' });

      // Return URL path
      return `/uploads/signatures/${fileName}`;
    } catch (error) {
      console.error('Error saving signature image:', error);
      throw new Error('Failed to save signature image');
    }
  }

  async validateSignature(signatureId: string): Promise<boolean> {
    try {
      const signature = await this.digitalSignatureModel.findOne({ signatureId });
      return !!signature && signature.agreementAccepted && signature.status === 'completed';
    } catch (error) {
      console.error('Error validating signature:', error);
      return false;
    }
  }

  async getSignatureStatistics() {
    try {
      const totalSignatures = await this.digitalSignatureModel.countDocuments();
      const completedSignatures = await this.digitalSignatureModel.countDocuments({
        status: 'completed'
      });
      const todaySignatures = await this.digitalSignatureModel.countDocuments({
        timestamp: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(23, 59, 59, 999))
        }
      });

      return {
        success: true,
        statistics: {
          total: totalSignatures,
          completed: completedSignatures,
          today: todaySignatures,
          completionRate: totalSignatures > 0 ? (completedSignatures / totalSignatures) * 100 : 0
        }
      };
    } catch (error) {
      console.error('Error getting signature statistics:', error);
      return {
        success: false,
        message: 'Failed to get signature statistics',
        error: error.message
      };
    }
  }
}