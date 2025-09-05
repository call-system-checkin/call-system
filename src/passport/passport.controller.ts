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
            return {
                status: "success",
                message: "passport_found",
                data: { passport }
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
            return {
                status: "success",
                message: "passport_created",
                data: { passport }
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
        @Body() body: { id: string },
        @UploadedFiles() files: { passport_photo?: any[], selfie_photo?: any[] } = {},
        @Req() req: any
    ) {
        checkApiKey(req);

        console.log('[UPLOAD_PASSPORT] Request body:', body);
        console.log('[UPLOAD_PASSPORT] Files received:', {
            passport_photo: files.passport_photo ? 'present' : 'missing',
            selfie_photo: files.selfie_photo ? 'present' : 'missing'
        });

        if (!body.id) {
            console.log('[UPLOAD_PASSPORT] Error: id is missing');
            return {
                status: "error",
                message: "id is required",
                data: null
            };
        }

        if (!files.passport_photo && !files.selfie_photo) {
            console.log('[UPLOAD_PASSPORT] Error: No files provided');
            return {
                status: "error",
                message: "At least one image (passport_photo or selfie_photo) is required",
                data: null
            };
        }

        const imageFiles: { passport_photo?: Buffer, selfie_photo?: Buffer } = {};

        if (files.passport_photo?.[0]) {
            imageFiles.passport_photo = files.passport_photo[0].buffer;
            console.log('[UPLOAD_PASSPORT] Passport photo size:', files.passport_photo[0].buffer.length);
        }

        if (files.selfie_photo?.[0]) {
            imageFiles.selfie_photo = files.selfie_photo[0].buffer;
            console.log('[UPLOAD_PASSPORT] Selfie photo size:', files.selfie_photo[0].buffer.length);
        }

        try {
            console.log('[UPLOAD_PASSPORT] Attempting to upload for id:', body.id);
            const updatedPassport = await this.passportService.uploadPassportImagesByID(
                body.id,
                imageFiles
            );

            if (updatedPassport) {
                console.log('[UPLOAD_PASSPORT] Success: Images uploaded successfully');
                return {
                    status: "success",
                    message: "images_uploaded_successfully",
                    data: { passport: updatedPassport }
                };
            }

            console.log('[UPLOAD_PASSPORT] Error: Service returned null/false');
            return {
                status: "error",
                message: "passport_not_found_or_upload_failed",
                data: { id: body.id, reason: "Service returned null" }
            };
        } catch (error) {
            console.error('[UPLOAD_PASSPORT] Exception occurred:', error);
            return {
                status: "error",
                message: "upload_failed_with_exception",
                data: { 
                    id: body.id, 
                    error: error.message,
                    stack: error.stack 
                }
            };
        }
    }

    @Get('list')
    async listPassports(@Req() req: any) {
        checkApiKey(req);
        
        const passports = await this.passportService.getAllPassports();
        return {
            status: "success",
            message: "passports_retrieved",
            data: { passports }
        };
    }

    @Post('search-by-name')
    async searchByName(@Body() body: { name: string }, @Req() req: any) {
        checkApiKey(req);
        
        const passports = await this.passportService.searchByName(body.name);
        return {
            status: "success",
            message: "passports_found",
            data: { passports }
        };
    }

    @Get(':id')
    async getPassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const passport = await this.passportService.getPassportById(id);
        return passport
            ? { status: "success", data: { passport } }
            : { status: "error", message: "not_found", data: null };
    }

    @Put(':id')
    async updatePassport(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        checkApiKey(req);
        const updated = await this.passportService.updatePassport(id, body);
        return updated
            ? { status: "success", data: { passport: updated } }
            : { status: "error", message: "update_failed", data: null };
    }

    @Delete(':id')
    async deletePassport(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.passportService.deletePassport(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }

    @Post('test-upload')
    @UseInterceptors(FileFieldsInterceptor([
        { name: 'passport_photo', maxCount: 1 },
        { name: 'selfie_photo', maxCount: 1 }
    ]))
    async testUpload(
        @Body() body: { id: string },
        @UploadedFiles() files: { passport_photo?: any[], selfie_photo?: any[] } = {},
        @Req() req: any
    ) {
        checkApiKey(req);

        console.log('[TEST_UPLOAD] Starting test upload...');
        
        if (!body.id) {
            return {
                status: "error",
                message: "id is required",
                data: null
            };
        }

        try {
            // Step 1: Check if passport exists
            console.log('[TEST_UPLOAD] Looking for passport with ID:', body.id);
            const passport = await this.passportService.getPassportById(body.id);
            
            if (!passport) {
                console.log('[TEST_UPLOAD] Passport not found');
                return {
                    status: "error",
                    message: "passport_not_found",
                    data: { id: body.id }
                };
            }

            console.log('[TEST_UPLOAD] Passport found:', passport.full_name);

            // Step 2: Check files
            if (!files.passport_photo && !files.selfie_photo) {
                return {
                    status: "error",
                    message: "no_files_provided",
                    data: null
                };
            }

            console.log('[TEST_UPLOAD] Files received:', {
                passport_photo: files.passport_photo ? `${files.passport_photo[0].buffer.length} bytes` : 'none',
                selfie_photo: files.selfie_photo ? `${files.selfie_photo[0].buffer.length} bytes` : 'none'
            });

            // Step 3: Try to update passport WITHOUT Cloudinary (just dummy URLs)
            const testImages = {
                passport_photo: files.passport_photo ? `test_passport_${Date.now()}.jpg` : undefined,
                selfie_photo: files.selfie_photo ? `test_selfie_${Date.now()}.jpg` : undefined
            };

            console.log('[TEST_UPLOAD] Attempting database update with test URLs...');
            const updatedPassport = await this.passportService.updatePassportImages(body.id, testImages);

            if (updatedPassport) {
                console.log('[TEST_UPLOAD] Database update successful');
                return {
                    status: "success",
                    message: "database_update_successful",
                    data: { 
                        passport: updatedPassport,
                        note: "This was a test - no actual images were uploaded to Cloudinary"
                    }
                };
            } else {
                console.log('[TEST_UPLOAD] Database update failed');
                return {
                    status: "error",
                    message: "database_update_failed",
                    data: { id: body.id }
                };
            }

        } catch (error) {
            console.error('[TEST_UPLOAD] Error:', error);
            return {
                status: "error",
                message: "test_failed",
                data: { 
                    id: body.id,
                    error: error.message,
                    stack: error.stack
                }
            };
        }
    }
}


