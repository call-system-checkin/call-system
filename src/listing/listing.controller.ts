import { Controller, Post, Body, Get, Put, Delete, Param, Query, UnauthorizedException, Req } from '@nestjs/common';
import { ListingService } from './listing.service';

const DEVICE_API_KEY = process.env.DEVICE_API_KEY || 'your_default_device_api_key';

function checkApiKey(req: any) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== DEVICE_API_KEY) {
    throw new UnauthorizedException('Invalid or missing X-API-KEY');
  }
}

@Controller('listing')
export class ListingController {
    constructor(private readonly listingService: ListingService) {}

    @Get('search')
    async searchListing(@Query('apartment_name') apartment_name: string, @Req() req: any) {
        checkApiKey(req);
        
        if (!apartment_name) {
            return {
                status: "error",
                message: "apartment_name_required",
                data: null
            };
        }
        
        const listing = await this.listingService.searchByApartmentName(apartment_name);
        if (listing) {
            return {
                status: "success",
                message: "listing_found",
                data: { listing }
            };
        }
        return {
            status: "error",
            message: "listing_not_found",
            data: null
        };
    }

    @Post('create')
    async createListing(@Body() body: any, @Req() req: any) {
        checkApiKey(req);
        
        const listing = await this.listingService.createListing(body);
        if (listing) {
            return {
                status: "success",
                message: "listing_created",
                data: { listing }
            };
        }
        return {
            status: "error",
            message: "listing_creation_failed",
            data: null
        };
    }

    @Get('list')
    async listListings(@Req() req: any) {
        checkApiKey(req);
        
        const listings = await this.listingService.getAllListings();
        return {
            status: "success",
            message: "listings_retrieved",
            data: { listings }
        };
    }

    @Get('search-room/:room_num')
    async searchByRoom(@Param('room_num') room_num: string, @Req() req: any) {
        checkApiKey(req);
        
        const listing = await this.listingService.searchByRoomNumber(room_num);
        if (listing) {
            return {
                status: "success",
                message: "listing_found",
                data: { listing }
            };
        }
        return {
            status: "error",
            message: "listing_not_found",
            data: null
        };
    }

    @Get(':id')
    async getListing(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const listing = await this.listingService.getListingById(id);
        return listing
            ? { status: "success", data: { listing } }
            : { status: "error", message: "not_found", data: null };
    }

    @Put(':id')
    async updateListing(@Param('id') id: string, @Body() body: any, @Req() req: any) {
        checkApiKey(req);
        const updated = await this.listingService.updateListing(id, body);
        return updated
            ? { status: "success", data: { listing: updated } }
            : { status: "error", message: "update_failed", data: null };
    }

    @Delete(':id')
    async deleteListing(@Param('id') id: string, @Req() req: any) {
        checkApiKey(req);
        const deleted = await this.listingService.deleteListing(id);
        return deleted
            ? { status: "success", message: "deleted" }
            : { status: "error", message: "delete_failed" };
    }
}
