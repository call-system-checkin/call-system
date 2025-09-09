import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary.service';

@Injectable()
export class SignatureService {
  constructor(
    @InjectModel('Signature') private signatureModel: Model<any>,
    @InjectModel('Reservation') private reservationModel: Model<any>,
    private readonly cloudinaryService: CloudinaryService
  ) {}

  async createOrUpdateSignature(searchCode: string, signature_url: string) {
    try {
      // Check if signature already exists for this confirmation code
      // Try to find by the searchCode which could be either confirmation_code or code_confirmed
      const existingSignature = await this.signatureModel.findOne({ 
        confirmation_code: searchCode 
      });
      
      if (existingSignature) {
        // Update existing signature
        return await this.signatureModel.findOneAndUpdate(
          { confirmation_code: searchCode },
          { 
            signature_url,
            updated_at: new Date()
          },
          { new: true }
        );
      } else {
        // Create new signature - always store as confirmation_code
        return await this.signatureModel.create({
          confirmation_code: searchCode,
          signature_url
        });
      }
    } catch (error) {
      console.error('[SignatureService] Error creating/updating signature:', error);
      return null;
    }
  }

  async normalizeConfirmationCode(searchCode: string) {
    try {
      // First check if we can find a reservation by code_confirmed
      let reservation = await this.reservationModel.findOne({ 
        code_confirmed: searchCode, 
        status: { $ne: 'Deleted' } 
      });

      if (reservation) {
        // If found by code_confirmed, use the code_confirmed value
        return reservation.code_confirmed;
      }

      // If not found by code_confirmed, try by confirmation_code
      reservation = await this.reservationModel.findOne({ 
        confirmation_code: searchCode, 
        status: { $ne: 'Deleted' } 
      });

      if (reservation) {
        // If found by confirmation_code, use that value or fall back to code_confirmed
        return reservation.confirmation_code || reservation.code_confirmed;
      }

      // If no reservation found, just use the original searchCode
      return searchCode;
    } catch (error) {
      console.error('[SignatureService] Error normalizing confirmation code:', error);
      return searchCode;
    }
  }

  async uploadSignature(searchCode: string, signatureBuffer: Buffer) {
    try {
      // Normalize the confirmation code to ensure consistency
      const normalizedCode = await this.normalizeConfirmationCode(searchCode);

      // Upload signature to Cloudinary
      const result = await this.cloudinaryService.uploadBuffer(
        signatureBuffer,
        'signatures',
        'signature_' + normalizedCode + '_' + Date.now()
      );
      
      const signature_url = (result as { secure_url: string }).secure_url;

      // Create or update signature record using normalized code
      const signature = await this.createOrUpdateSignature(normalizedCode, signature_url);

      if (!signature) {
        throw new Error('Failed to create signature record');
      }

      return {
        signature,
        signature_url
      };
    } catch (error) {
      console.error('[SignatureService] Error uploading signature:', error);
      return null;
    }
  }

  async getSignatureByConfirmationCode(confirmation_code: string) {
    try {
      return await this.signatureModel.findOne({ confirmation_code }).exec();
    } catch (error) {
      console.error('[SignatureService] Error fetching signature:', error);
      return null;
    }
  }

  async getAllSignatures() {
    try {
      return await this.signatureModel.find().exec();
    } catch (error) {
      console.error('[SignatureService] Error fetching all signatures:', error);
      return [];
    }
  }

  async deleteSignature(id: string) {
    try {
      const result = await this.signatureModel.deleteOne({ _id: id });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('[SignatureService] Error deleting signature:', error);
      return false;
    }
  }
}