import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class ListingService {
  constructor(
    @InjectModel('Listing') private listingModel: Model<any>
  ) {}

  async searchByApartmentName(apartment_name: string) {
    try {
      return await this.listingModel.findOne({
        apartment_name: { $regex: apartment_name, $options: 'i' }
      }).exec();
    } catch (error) {
      console.error('[ListingService] Error searching listing:', error);
      return null;
    }
  }

  async createListing(data: any) {
    try {
      return await this.listingModel.create(data);
    } catch (error) {
      console.error('[ListingService] Error creating listing:', error);
      return null;
    }
  }

  async getAllListings() {
    try {
      return await this.listingModel.find().exec();
    } catch (error) {
      console.error('[ListingService] Error fetching listings:', error);
      return [];
    }
  }

  async searchByRoomNumber(room_num: string) {
    try {
      return await this.listingModel.findOne({ room_num }).exec();
    } catch (error) {
      console.error('[ListingService] Error searching by room number:', error);
      return null;
    }
  }


  async searchListings(query: any) {
    try {
      const filter: any = {};
      
      if (query.apartment_name) {
        filter.apartment_name = { $regex: query.apartment_name, $options: 'i' };
      }
      
      if (query.room_num) {
        filter.room_num = query.room_num;
      }
      
      return await this.listingModel.find(filter).exec();
    } catch (error) {
      console.error('[ListingService] Error searching listings:', error);
      throw error;
    }
  }

  async createOrUpdateListing(listingData: any) {
    try {
      const existingListing = await this.listingModel.findOne({ 
        apartment_name: listingData.apartment_name 
      });
      
      if (existingListing) {
        return await this.listingModel.findOneAndUpdate(
          { apartment_name: listingData.apartment_name },
          listingData,
          { new: true }
        );
      } else {
        return await this.listingModel.create(listingData);
      }
    } catch (error) {
      console.error('[ListingService] Error creating/updating listing:', error);
      throw new HttpException('Error creating/updating listing', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getListingById(id: string) {
    return await this.listingModel.findById(id).exec();
  }

  async updateListing(id: string, update: any) {
    return await this.listingModel.findByIdAndUpdate(id, update, { new: true }).exec();
  }

  async deleteListing(id: string) {
    const result = await this.listingModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  }

}
