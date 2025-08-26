import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportController } from './passport.controller';
import { PassportService } from './passport.service';
import { PassportSchema } from './schema/passport.entity';
import { CloudinaryService } from '../common/cloudinary.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Passport', schema: PassportSchema }])
  ],
  controllers: [PassportController],
  providers: [PassportService, CloudinaryService],
  exports: [PassportService, MongooseModule]
})
export class PassportModule {}
