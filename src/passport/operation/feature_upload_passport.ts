import { PassportService } from '../passport.service';

export class UploadPassport {
    static async processImageUpload(
        body: { 
            id: string,
            passport_photo?: string,
            selfie_photo?: string
        },
        files: { passport_photo?: any[], selfie_photo?: any[] } = {},
        passportService: PassportService
    ) {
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
            const updatedPassport = await passportService.uploadPassportImagesByID(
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
}