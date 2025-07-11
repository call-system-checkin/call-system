import { Module } from '@nestjs/common';
import { OperatorsController } from './operators.controller';
import { OperatorsService } from './operators.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Operator, OperatorSchema } from './schema/operators.schema';
import { OperatorBrowser, OperatorBrowserSchema } from 'src/operators-broswer/schema/operators.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Operator.name, schema: OperatorSchema },
      { name: OperatorBrowser.name, schema: OperatorBrowserSchema }
    ]),
  ],
  controllers: [OperatorsController],
  providers: [OperatorsService],
  exports: [OperatorsService], // Export OperatorsService so it can be used in other modules
})
export class OperatorsModule {}
