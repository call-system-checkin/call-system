import { Controller, Post, Body, Get, Put, Delete, Param, UnauthorizedException, Req } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { FeatureCountryList } from './operation/feature_country_list';
import { FeatureGetKeyRooms } from './operation/feature_get_key_rooms';
import { FeatureApprovePassport } from './operation/feature_approve_passport';


const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('online-checkin')
export class ReservationController {
    constructor(private readonly reservationService: ReservationService) {}

    @Post('search_reservations')
    async searchReservation(
        @Body() body: { code_confirmed?: string; confirmation_code?: string },
        @Req() req: any
    ) {
        checkApiKey(req);
        
        // Support both field names for flexibility
        const searchCode = body.code_confirmed || body.confirmation_code;
        
        if (!searchCode) {
            return {
                status: "error",
                message: "code_confirmed or confirmation_code is required",
                data: null
            };
        }
        
        const result = await this.reservationService.searchReservation(searchCode);
        if (result) {
            return result; // Just return the result from the service
        }
        return {
            status: "error",
            message: "reservation_not_found",
            data: null
        };
    }

    @Post('create')
    async createReservation(
        @Body() body: {
            guest_name: string;
            guest_email: string;
            guest_phone: string;
            check_in_date: string;
            check_out_date: string;
            number_of_guests?: number;
            reference?: string;
            apartment_name?: string;
        },
        @Req() req: any
    ) {
        checkApiKey(req);
        
        try {
            console.log('[ReservationController] Creating reservation with data:', body);
            const reservation = await this.reservationService.createReservation(body);
            if (reservation) {
                return {
                    status: "success",
                    message: "reservation_created",
                    data: { reservation }
                };
            }
            return {
                status: "error",
                message: "reservation_creation_failed",
                data: null
            };
        } catch (error) {
            console.error('[ReservationController] Error in createReservation:', error);
            return {
                status: "error",
                message: "reservation_creation_failed",
                data: { error: error.message }
            };
        }
    }

    @Post('reservation/cancel')
    async cancelReservation(
        @Body() body: { code_confirmed: string },
        @Req() req: any
    ) {
        checkApiKey(req);
        
        const success = await this.reservationService.cancelReservation(body.code_confirmed);
        return {
            status: success ? "success" : "error",
            message: success ? "reservation_cancelled" : "cancellation_failed",
            data: { cancelled: success }
        };
    }

    @Post('country_list')
    async getCountryList(@Req() req: any) {
        checkApiKey(req);
        return FeatureCountryList.getCountryList();
    }

    @Post('key-code')
    async getKeyCode(
        @Body() body: { confirmation_code: string },
        @Req() req: any
    ) {
        checkApiKey(req);
        
        if (!body.confirmation_code) {
            return {
                status: "error",
                message: "confirmation_code is required",
                data: null
            };
        }
        
        const result = await this.reservationService.searchReservationWithDoorCode(body.confirmation_code);
        if (!result || result.status === "error") {
            return {
                status: "error",
                message: "reservation_not_found",
                data: null
            };
        }
        
        // Pass the result data to get key codes
        return FeatureGetKeyRooms.getKeyCodesResponse(result.data);
    }

    @Get('reservation/list')
    async listReservations(@Req() req: any) {
        checkApiKey(req);
        
        const reservations = await this.reservationService.getAllReservations();
        return {
            status: "success",
            message: "reservations_retrieved",
            data: { reservations }
        };
    }

    @Get('reservation/list-cancelled')
    async listCancelledReservations(@Req() req: any) {
        checkApiKey(req);
        
        const reservations = await this.reservationService.getCancelledReservations();
        console.log('[ReservationController] Service returned all cancelled reservations:', reservations.length);
        
        return {
            success: true,
            reservations,
            message: reservations.length === 0 ? 'No cancelled reservations found' : undefined
        };
    }

    @Post('link-passport')
    async linkPassport(
        @Body() body: { code_confirmed: string; passport_data: any },
        @Req() req: any
    ) {
        checkApiKey(req);
        // Link passport by code_confirmed instead of passport_id
        const success = await this.reservationService.linkPassportByCodeConfirmed(body.code_confirmed, body.passport_data);
        return {
            status: success ? "success" : "error",
            message: success ? "passport_linked" : "linking_failed",
            data: { linked: success }
        };
    }

    @Get('reservation/list-inactive')
    async listInactiveReservations(@Req() req: any) {
        checkApiKey(req);
        const reservations = await this.reservationService.getInactiveReservations();
        return {
            status: "success",
            message: "inactive_reservations_retrieved",
            data: { reservations }
        };
    }

    @Get('reservation/:id')
    async getReservation(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const reservation = await this.reservationService.getReservationById(id);
        return reservation
            ? { status: "success", data: { reservation } }
            : { status: "error", message: "not_found", data: null };
    }

    @Put('reservation/:id')
    async updateReservation(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        checkApiKey(req);
        const updated = await this.reservationService.updateReservation(id, body);
        return updated
            ? { status: "success", data: { reservation: updated } }
            : { status: "error", message: "update_failed", data: null };
    }

    @Delete('reservation/:id')
    async deleteReservation(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.reservationService.deleteReservation(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Post('reservation/:id/soft-delete')
    async softDeleteReservation(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const result = await this.reservationService.softDeleteReservation(id);
        if (result === null) {
            return { status: "error", message: "not_found" };
        }
        return result
            ? { status: "success", message: "soft_deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Post('approve-passport')
    async approvePassport(
        @Body() body: { confirmation_code?: string; code_confirmed?: string; approved?: boolean },
        @Req() req: any
    ) {
        checkApiKey(req);
        
        // Support both field names
        const confirmationCode = body.confirmation_code || body.code_confirmed;
        const approved = body.approved !== undefined ? body.approved : true; // Default to true for backward compatibility
        
        if (!confirmationCode) {
            return {
                status: "error",
                message: "confirmation_code is required",
                data: null
            };
        }
        
        console.log('[ReservationController] Using FeatureApprovePassport for code:', confirmationCode, 'approved:', approved);
        
        // Use the feature class
        const result = await FeatureApprovePassport.updatePassportStatus(this.reservationService, confirmationCode, approved);
        
        return {
            status: result.success ? "success" : "error",
            message: result.message,
            data: result.data || null
        };
    }

    @Get('status/:confirmationCode')
    async getReservationStatus(@Param('confirmationCode') confirmationCode: string) {
        try {
            // Find reservation by confirmation code
            const result = await this.reservationService.searchReservation(confirmationCode);
            
            if (!result || result.status === "error") {
                return {
                    success: false,
                    message: 'Reservation not found'
                };
            }

            const reservation = result.data?.reservation;
            
            return {
                success: true,
                data: {
                    hasDigitalSignature: false, // Will be updated when you implement signature storage
                    hasPassportVerification: false, // Will be updated when you implement verification storage
                    isCheckInComplete: (reservation as any)?.status === 'Completed',
                    guestInfo: {
                        name: reservation?.guest_name,
                        email: (reservation as any)?.guest_email,
                        phone: (reservation as any)?.guest_phone
                    },
                    reservationInfo: reservation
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
            const { confirmationCode } = body;
            
            // Find reservation first
            const result = await this.reservationService.searchReservation(confirmationCode);
            
            if (!result || result.status === "error") {
                return {
                    success: false,
                    message: 'Reservation not found'
                };
            }

            const checkInId = `checkin_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
            
            console.log('Check-in completed for:', confirmationCode);
            
            return {
                success: true,
                message: 'Check-in completed successfully',
                checkInId
            };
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
