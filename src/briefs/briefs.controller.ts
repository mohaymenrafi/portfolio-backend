import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { parseDay } from '../journal/journal.service';
import { BriefTokenGuard } from './brief-token.guard';
import { PutBriefDto } from './dto/put-brief.dto';

@ApiExcludeController()
@Controller('briefs')
export class BriefsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Read by the extension (your normal login). */
  @UseGuards(AuthGuard)
  @Get(':date')
  async findOne(@Param('date') date: string) {
    const brief = await this.prisma.dailyBrief.findUnique({
      where: { date: parseDay(date) },
    });
    return {
      brief: brief
        ? {
            date,
            ...(brief.payload as object),
            updatedAt: brief.updatedAt,
          }
        : null,
    };
  }

  /** Written by the daily-plan bot after it posts to Discord. */
  @UseGuards(BriefTokenGuard)
  @Put(':date')
  async upsert(@Param('date') date: string, @Body() dto: PutBriefDto) {
    const day = parseDay(date);
    const payload = { ...dto } as unknown as Prisma.InputJsonObject;
    await this.prisma.dailyBrief.upsert({
      where: { date: day },
      create: { date: day, payload },
      update: { payload },
    });
    return { ok: true, date };
  }
}
