import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { DigitalSignatureService } from '../signature/digital-signature.service';
import { PassportVerificationService } from '../passport/passport-verification.service';

@Controller('reservation')
export class ReservationCheckInController {
  constructor(
    private readonly reservationService: ReservationService,
    private readonly digitalSignatureService: DigitalSignatureService,
    private readonly passportVerificationService: PassportVerificationService,
  ) {}

  @Get('status/:confirmationCode')
  async getReservationStatus(@Param('confirmationCode') confirmationCode: string) {
    try {
      // Get reservation data - TODO: Replace with your actual service method
      const reservation = null; // await this.reservationService.getByConfirmationCode(confirmationCode);
      
      // Check for digital signature
      const signatureResult = await this.digitalSignatureService.getSignatureByConfirmationCode(confirmationCode);
      const hasDigitalSignature = signatureResult.success && signatureResult.signature;
      
      // Check for passport verification
      const verificationResult = await this.passportVerificationService.getVerificationByConfirmationCode(confirmationCode);
      const hasPassportVerification = verificationResult.success && verificationResult.verification;
      
      // Check if check-in is complete
      const isCheckInComplete = (reservation as any)?.status === 'completed';
      
      return {
        success: true,
        data: {
          hasDigitalSignature: !!hasDigitalSignature,
          hasPassportVerification: !!hasPassportVerification,
          isCheckInComplete,
          guestInfo: reservation || {},
          reservationInfo: reservation || {}
        }
      };
    } catch (error) {
      console.error('Error getting reservation status:', error);
      return {
        success: false,
        message: 'Failed to get reservation status',
        error: error.message
      };
    }
  }

  @Post('complete-checkin')
  async completeCheckIn(@Body() body: { 
    confirmationCode: string; 
    completedAt?: string;
    guestId?: string;
    completedVia?: string;
  }) {
    try {
      const { confirmationCode, completedAt, guestId, completedVia } = body;
      
      // Validate that both signature and verification exist
      const signatureResult = await this.digitalSignatureService.getSignatureByConfirmationCode(confirmationCode);
      const verificationResult = await this.passportVerificationService.getVerificationByConfirmationCode(confirmationCode);
      
      if (!signatureResult.success || !verificationResult.success) {
        return {
          success: false,
          message: 'Digital signature and passport verification are required before completing check-in'
        };
      }
      
      // Update reservation status
      const checkInId = `checkin_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      
      // Update reservation - TODO: Replace with your actual service method
      const result = true; // await this.reservationService.updateStatus(confirmationCode, 'completed');
      
      if (result) {
        return {
          success: true,
          message: 'Check-in completed successfully',
          checkInId
        };
      } else {
        return {
          success: false,
          message: 'Failed to complete check-in'
        };
      }
    } catch (error) {
      console.error('Error completing check-in:', error);
      return {
        success: false,
        message: 'Failed to complete check-in process',
        error: error.message
      };
    }
  }
}