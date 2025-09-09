import { Controller, Post, Body, Get, Put, Delete, Param, UnauthorizedException, Req } from '@nestjs/common';
import { ReservationService } from './reservation.service';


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

    @Post('cancel')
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
        
        return {
            status: "success",
            message: "save_success",
            countries: [
                {
                    "code": "JP",
                    "name": "Japan",
                    "language": "Japanese",
                    "order": "1"
                },
                {
                    "code": "CN",
                    "name": "China",
                    "language": "Chinese",
                    "order": "2"
                },
                {
                    "code": "KR",
                    "name": "South Korea",
                    "language": "Korean",
                    "order": "3"
                },
                {
                    "code": "TW",
                    "name": "Taiwan",
                    "language": "Chinese",
                    "order": "4"
                },
                {
                    "code": "US",
                    "name": "United States",
                    "language": "English",
                    "order": "5"
                },
                {
                    "code": "GB",
                    "name": "United Kingdom",
                    "language": "English",
                    "order": "6"
                },
                {
                    "code": "CA",
                    "name": "Canada",
                    "language": "English",
                    "order": "7"
                },
                {
                    "code": "AU",
                    "name": "Australia",
                    "language": "English",
                    "order": "8"
                },
                {
                    "code": "DE",
                    "name": "Germany",
                    "language": "German",
                    "order": "9"
                },
                {
                    "code": "FR",
                    "name": "France",
                    "language": "French",
                    "order": "10"
                },
                {
                    "code": "IT",
                    "name": "Italy",
                    "language": "Italian",
                    "order": "11"
                },
                {
                    "code": "ES",
                    "name": "Spain",
                    "language": "Spanish",
                    "order": "12"
                },
                {
                    "code": "BR",
                    "name": "Brazil",
                    "language": "Portuguese",
                    "order": "13"
                },
                {
                    "code": "IN",
                    "name": "India",
                    "language": "Hindi",
                    "order": "14"
                },
                {
                    "code": "TH",
                    "name": "Thailand",
                    "language": "Thai",
                    "order": "15"
                },
                {
                    "code": "VN",
                    "name": "Vietnam",
                    "language": "Vietnamese",
                    "order": "16"
                },
                {
                    "code": "PH",
                    "name": "Philippines",
                    "language": "Filipino",
                    "order": "17"
                },
                {
                    "code": "ID",
                    "name": "Indonesia",
                    "language": "Indonesian",
                    "order": "18"
                },
                {
                    "code": "MY",
                    "name": "Malaysia",
                    "language": "Malay",
                    "order": "19"
                },
                {
                    "code": "SG",
                    "name": "Singapore",
                    "language": "English",
                    "order": "20"
                }
            ]
        };
    }

    @Get('list')
    async listReservations(@Req() req: any) {
        checkApiKey(req);
        
        const reservations = await this.reservationService.getAllReservations();
        return {
            status: "success",
            message: "reservations_retrieved",
            data: { reservations }
        };
    }

    @Get('list-cancelled')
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

    @Get('list-inactive')
    async listInactiveReservations(@Req() req: any) {
        checkApiKey(req);
        const reservations = await this.reservationService.getInactiveReservations();
        return {
            status: "success",
            message: "inactive_reservations_retrieved",
            data: { reservations }
        };
    }

    @Get(':id')
    async getReservation(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const reservation = await this.reservationService.getReservationById(id);
        return reservation
            ? { status: "success", data: { reservation } }
            : { status: "error", message: "not_found", data: null };
    }

    @Put(':id')
    async updateReservation(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        checkApiKey(req);
        const updated = await this.reservationService.updateReservation(id, body);
        return updated
            ? { status: "success", data: { reservation: updated } }
            : { status: "error", message: "update_failed", data: null };
    }

    @Delete(':id')
    async deleteReservation(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.reservationService.deleteReservation(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Post(':id/soft-delete')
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
}
        