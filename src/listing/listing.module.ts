import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ListingController } from './listing.controller';
import { ListingService } from './listing.service';
import { ListingSchema } from './schema/listing.entity';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Listing', schema: ListingSchema }])
  ],
  controllers: [ListingController],
  providers: [ListingService],
  exports: [ListingService, MongooseModule]
})
export class ListingModule {}
