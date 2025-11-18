import { Controller, Post, Body, Get, Delete, Param, UnauthorizedException, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SignatureService } from './signature.service';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('online-checkin')
export class SignatureController {
  constructor(private readonly signatureService: SignatureService) {}

  @Post('save_signature')
  @UseInterceptors(FileInterceptor('signature'))
  async uploadSignature(
    @Body() body: { 
      confirmation_code?: string;
      code_confirmed?: string;
      signature?: string; // base64 signature
    },
    @UploadedFile() file: Express.Multer.File,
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

    let signatureBuffer: Buffer | undefined;

    // Handle file upload (priority over base64)
    if (file) {
      signatureBuffer = file.buffer;
    } 
    // Handle base64 upload
    else if (body.signature) {
      try {
        // Remove data URI prefix if present
        let base64Data = body.signature.replace(/^data:image\/[a-z]+;base64,/, '');
        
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
        
        signatureBuffer = Buffer.from(base64Data, 'base64');
      } catch (error) {
        return {
          status: "error",
          message: "Invalid base64 format for signature",
          data: { error: error.message }
        };
      }
    }

    if (!signatureBuffer) {
      return {
        status: "error",
        message: "Signature is required (either as file or base64)",
        data: null
      };
    }

    try {
      const result = await this.signatureService.uploadSignature(
        searchCode,
        signatureBuffer
      );

      if (result) {
        return {
          status: "success",
          message: "save_success",
          filePath: result.signature_url
        };
      }

      return {
        status: "error",
        message: "reservation_not_found_or_signature_upload_failed",
        data: { code: searchCode }
      };
    } catch (error) {
      console.error('[SignatureController] Error uploading signature:', error);
      return {
        status: "error",
        message: "signature_upload_failed_with_exception",
        data: { 
          code: searchCode, 
          error: error.message
        }
      };
    }
  }

  @Get('by-confirmation/:confirmation_code')
  async getSignatureByConfirmation(
    @Param('confirmation_code') confirmation_code: string,
    @Req() req: any
  ) {
    checkApiKey(req);
    
    const signature = await this.signatureService.getSignatureByConfirmationCode(confirmation_code);
    return signature
      ? { status: "success", data: { signature } }
      : { status: "error", message: "signature_not_found", data: null };
  }

  @Get('signature/list')
  async getAllSignatures(@Req() req: any) {
    checkApiKey(req);
    
    const signatures = await this.signatureService.getAllSignatures();
    return {
      status: "success",
      message: "signatures_retrieved",
      data: { signatures }
    };
  }

  @Delete('signature/:id')
  async deleteSignature(@Param('id') id: string, @Req() req: any) {
    checkApiKey(req);
    
    const deleted = await this.signatureService.deleteSignature(id);
    return deleted
      ? { status: "success", message: "signature_deleted" }
      : { status: "error", message: "delete_failed" };
  }



}