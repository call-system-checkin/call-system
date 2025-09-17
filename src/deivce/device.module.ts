import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DeviceSchema } from './schema/device.schema';
import { DeviceService } from './device.service';
import { DeviceController } from './device.controller';
import { RoomsModule } from '../rooms/rooms.module';
import { RegisteredDeviceSchema } from './schema/registered-device.schema';
import { RegisteredDeviceController } from './registered-device.controller';
import { RegisteredDeviceService } from './registered-device.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Device', schema: DeviceSchema },
      { name: 'RegisteredDevice', schema: RegisteredDeviceSchema }
    ]),
    RoomsModule,
  ],
  providers: [DeviceService, RegisteredDeviceService],
  controllers: [DeviceController, RegisteredDeviceController],
  exports: [DeviceService, RegisteredDeviceService],
})
export class DeviceModule {}
