import { Module } from '@nestjs/common';
import { BriefsController } from './briefs.controller';

@Module({ controllers: [BriefsController] })
export class BriefsModule {}
