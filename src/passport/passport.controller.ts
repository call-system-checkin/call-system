import { Controller, Post, Body, UseInterceptors, UploadedFiles, Get, Put, Delete, Param, UnauthorizedException, Req } from '@nestjs/common';
import { PassportService } from './passport.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';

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

    @Get('search/:id')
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

        if (!body.id) {
            return {
                status: "error",
                message: "id is required",
                data: null
            };
        }

        // Check if at least one image is provided (either file or base64)
        const hasFileUpload = files.passport_photo || files.selfie_photo;
        const hasBase64Upload = body.passport_photo || body.selfie_photo;

        if (!hasFileUpload && !hasBase64Upload) {
            return {
                status: "error",
                message: "At least one image (passport_photo or selfie_photo) is required",
                data: null
            };
        }

        const imageFiles: { passport_photo?: Buffer, selfie_photo?: Buffer } = {};

        // Handle file uploads (priority over base64)
        if (files.passport_photo?.[0]) {
            imageFiles.passport_photo = files.passport_photo[0].buffer;
        }

        if (files.selfie_photo?.[0]) {
            imageFiles.selfie_photo = files.selfie_photo[0].buffer;
        }

        // Handle base64 uploads (only if no file upload for the same field)
        if (body.passport_photo && !imageFiles.passport_photo) {
            try {
                // Remove data URI prefix if present
                let base64Data = body.passport_photo.replace(/^data:image\/[a-z]+;base64,/, '');
                
                // Clean base64 string - remove any whitespace, newlines, etc.
                base64Data = base64Data.replace(/\s/g, '');
                
                // More flexible base64 validation
                if (base64Data.length === 0) {
                    throw new Error('Empty base64 data');
                }
                
                // Add padding if needed
                while (base64Data.length % 4) {
                    base64Data += '=';
                }
                
                imageFiles.passport_photo = Buffer.from(base64Data, 'base64');
            } catch (error) {
                return {
                    status: "error",
                    message: "Invalid base64 format for passport_photo",
                    data: { error: error.message }
                };
            }
        }

        if (body.selfie_photo && !imageFiles.selfie_photo) {
            try {
                // Remove data URI prefix if present
                let base64Data = body.selfie_photo.replace(/^data:image\/[a-z]+;base64,/, '');
                
                // Clean base64 string - remove any whitespace, newlines, etc.
                base64Data = base64Data.replace(/\s/g, '');
                
                // More flexible base64 validation
                if (base64Data.length === 0) {
                    throw new Error('Empty base64 data');
                }
                
                // Add padding if needed
                while (base64Data.length % 4) {
                    base64Data += '=';
                }
                
                imageFiles.selfie_photo = Buffer.from(base64Data, 'base64');
            } catch (error) {
                return {
                    status: "error",
                    message: "Invalid base64 format for selfie_photo",
                    data: { error: error.message }
                };
            }
        }

        try {
            const updatedPassport = await this.passportService.uploadPassportImagesByID(
                body.id,
                imageFiles
            );

            if (updatedPassport) {
                // Build response based on what was uploaded
                const response: any = {
                    status: "success",
                    message: "save_success"
                };

                const uploadedBoth = imageFiles.passport_photo && imageFiles.selfie_photo;

                if (uploadedBoth) {
                    // Both images uploaded - use specific URLs
                    response.passport_photo_url = updatedPassport.passport_photo;
                    response.selfie_photo_url = updatedPassport.selfie_photo;
                } else {
                    // Single image uploaded - use filePath
                    if (imageFiles.passport_photo) {
                        response.filePath = updatedPassport.passport_photo;
                    } else if (imageFiles.selfie_photo) {
                        response.filePath = updatedPassport.selfie_photo;
                    }
                }

                return response;
            }

            return {
                status: "error",
                message: "passport_not_found_or_upload_failed",
                data: { id: body.id }
            };
        } catch (error) {
            console.error('[UPLOAD_PASSPORT] Exception occurred:', error);
            return {
                status: "error",
                message: "upload_failed_with_exception",
                data: { 
                    id: body.id, 
                    error: error.message
                }
            };
        }
    }

    @Get('list')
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

    @Post('search-by-name')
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

    @Get(':id')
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

    @Put(':id')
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

    @Delete(':id')
    async deletePassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.passportService.deletePassport(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Delete('all')
    async deleteAllPassports(@Req() req: any) {
        checkApiKey(req);
        const deletedCount = await this.passportService.deleteAllPassports();
        return {
            status: "success",
            message: "all_passports_deleted",
            data: { deletedCount }
        };
    }
}



