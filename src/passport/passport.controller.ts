import { Controller, Post, Body, UseInterceptors, UploadedFiles, Get, Put, Delete, Param, UnauthorizedException, Req } from '@nestjs/common';
import { PassportService } from './passport.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { UploadPassport } from './operation/feature_upload_passport';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('online-checkin')
export class PassportController {
    constructor(private readonly passportService: PassportService) {}

    @Get('passport/search/:id')
    async searchPassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        
        const passport = await this.passportService.searchPassportById(id);
        if (passport) {
            const passportWithId = { ...passport.toObject(), id: passport._id };
            delete passportWithId._id;
            return {
                status: "success",
                message: "passport_found",
                data: { passport: passportWithId }
            };
        }
        return {
            status: "error",
            message: "passport_not_found",
            data: null
        };
    }

    @Post('save_passport')
    async createPassport(
        @Body() body: any = {},
        @Req() req: any
    ) {
        checkApiKey(req);

        // Accept both undefined and empty body, but check for required fields
        if (!body || Object.keys(body).length === 0) {
            return {
                status: "error",
                message: "No data provided for passport creation",
                data: null
            };
        }

        // Normalize confirmation_code
        if (!body.confirmation_code && body.code_confirmed) {
            body.confirmation_code = body.code_confirmed;
        }

        if (body.gender) {
            body.gender = body.gender.toLowerCase();
        }

        // Remove image handling - images will be uploaded separately
        delete body.passport_photo;
        delete body.selfie_photo;

        const passport = await this.passportService.createPassport(body);
        if (passport) {
            const passportWithId = { ...passport.toObject(), id: passport._id };
            delete passportWithId._id;
            return {
                status: "success",
                message: "passport_created",
                data: { passport: passportWithId }
            };
        }
        return {
            status: "error",
            message: "passport_creation_failed",
            data: null
        };
    }

    @Post('upload_passport')
    @UseInterceptors(FileFieldsInterceptor([
        { name: 'passport_photo', maxCount: 1 },
        { name: 'selfie_photo', maxCount: 1 }
    ]))
    async uploadImages(
        @Body() body: { 
            id: string,
            passport_photo?: string,
            selfie_photo?: string
        },
        @UploadedFiles() files: { passport_photo?: any[], selfie_photo?: any[] } = {},
        @Req() req: any
    ) {
        checkApiKey(req);

        return await UploadPassport.processImageUpload(body, files, this.passportService);
    }

    @Get('passport/list')
    async listPassports(@Req() req: any) {
        checkApiKey(req);
        
        const passports = await this.passportService.getAllPassports();
        const passportsWithId = passports.map(passport => {
            const passportWithId = { ...passport.toObject(), id: passport._id };
            delete passportWithId._id;
            return passportWithId;
        });
        return {
            status: "success",
            message: "passports_retrieved",
            data: { passports: passportsWithId }
        };
    }

    @Post('search-passport-by-name')
    async searchByName(@Body() body: { name: string }, @Req() req: any) {
        checkApiKey(req);
        
        const passports = await this.passportService.searchByName(body.name);
        const passportsWithId = passports.map(passport => {
            const passportWithId = { ...passport.toObject(), id: passport._id };
            delete passportWithId._id;
            return passportWithId;
        });
        return {
            status: "success",
            message: "passports_found",
            data: { passports: passportsWithId }
        };
    }

    @Get('passport/:id')
    async getPassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const passport = await this.passportService.getPassportById(id);
        if (passport) {
            const passportWithId = { ...passport.toObject(), id: passport._id };
            delete passportWithId._id;
            return { status: "success", data: { passport: passportWithId } };
        }
        return { status: "error", message: "not_found", data: null };
    }

    @Put('passport/:id')
    async updatePassport(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        checkApiKey(req);
        const updated = await this.passportService.updatePassport(id, body);
        if (updated) {
            const passportWithId = { ...updated.toObject(), id: updated._id };
            delete passportWithId._id;
            return { status: "success", data: { passport: passportWithId } };
        }
        return { status: "error", message: "update_failed", data: null };
    }

    @Delete('passport/:id')
    async deletePassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.passportService.deletePassport(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Delete('all_passport')
    async deleteAllPassports(@Req() req: any) {
        checkApiKey(req);
        const deletedCount = await this.passportService.deleteAllPassports();
        return {
            status: "success",
            message: "all_passports_deleted",
            data: { deletedCount }
        };
    }

    @Post('verify-documents')
    async submitPassportVerification(@Body() body: {
        guestId: string;
        confirmationCode: string;
        passportImageBase64: string;
        selfieImageBase64: string;
        passportInfo?: any;
        timestamp: string;
    }) {
        try {
            console.log('Passport verification submitted for:', body.confirmationCode);
            
            const verificationId = `pv_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
            
            return {
                success: true,
                message: 'Passport verification submitted successfully',
                verificationId
            };
        } catch (error) {
            console.error('Error submitting passport verification:', error);
            return {
                success: false,
                message: 'Failed to submit passport verification',
                error: error.message
            };
        }
    }
}
