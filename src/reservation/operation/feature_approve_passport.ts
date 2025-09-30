export class FeatureApprovePassport {

    static async updatePassportStatus(reservationService: any, confirmationCode: string, approved: boolean): Promise<{ success: boolean; message: string; data?: any }> {
        try {
            console.log('[FeatureApprovePassport] Updating passport status for confirmation code:', confirmationCode, 'to:', approved);
            
            // First, get the current reservation to check its status
            const currentReservation = await reservationService.searchReservation(confirmationCode);
            
            if (!currentReservation || currentReservation.status !== 'success') {
                return {
                    success: false,
                    message: 'Reservation not found'
                };
            }

            const reservation = currentReservation.data?.reservation;
            
            // Check if trying to approve an already approved passport
            if (approved && reservation?.passport_approved === true) {
                return {
                    success: false,
                    message: 'Passport is already approved'
                };
            }

            // Check if trying to disapprove an already disapproved passport
            if (!approved && reservation?.passport_approved === false) {
                return {
                    success: false,
                    message: 'Passport is already disapproved'
                };
            }
            
            // Find and update the reservation
            const result = await reservationService.updatePassportStatus(confirmationCode, approved);
            
            if (result) {
                return {
                    success: true,
                    message: approved ? 'Passport approved successfully' : 'Passport disapproved successfully',
                    data: { 
                        confirmation_code: confirmationCode, 
                        passport_approved: approved 
                    }
                };
            } else {
                return {
                    success: false,
                    message: 'Failed to update passport status'
                };
            }
        } catch (error) {
            console.error('[FeatureApprovePassport] Error updating passport status:', error);
            return {
                success: false,
                message: 'Error updating passport status: ' + error.message
            };
        }
    }
}