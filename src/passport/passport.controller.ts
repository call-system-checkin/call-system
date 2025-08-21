import { Controller, Post, Body, Get, Put, Delete, Param, UnauthorizedException, Req } from '@nestjs/common';
import { PassportService } from './passport.service';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('passport')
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

    @Post('create')
    async createPassport(@Body() body: any, @Req() req: any) {
        checkApiKey(req);
        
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
}
