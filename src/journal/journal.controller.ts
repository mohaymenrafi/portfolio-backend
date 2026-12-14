import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeController } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { UserId } from '../auth/user-id.decorator';
import { RangeDto } from './dto/range.dto';
import { SetDoneDto } from './dto/set-done.dto';
import { UpsertDayDto } from './dto/upsert-day.dto';
import { JournalService } from './journal.service';

// Private: every route needs a session, every query is scoped to the
// signed-in user, and the controller is left out of the public Swagger docs.
@ApiExcludeController()
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('journal')
export class JournalController {
  constructor(private readonly journal: JournalService) {}

  @Get()
  findRange(@UserId() userId: string, @Query() query: RangeDto) {
    return this.journal.findRange(userId, query.to, query.days);
  }

  @Get('stats')
  stats(@UserId() userId: string, @Query() query: RangeDto) {
    return this.journal.stats(userId, query.to, query.days);
  }

  @Patch('items/:id')
  setItemDone(
    @UserId() userId: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetDoneDto,
  ) {
    return this.journal.setItemDone(userId, id, dto.done);
  }

  @Get(':date')
  async findOne(@UserId() userId: string, @Param('date') date: string) {
    // `{ day: null }` instead of a bare null, so the body is always JSON.
    return { day: await this.journal.findOne(userId, date) };
  }

  @Put(':date')
  upsert(
    @UserId() userId: string,
    @Param('date') date: string,
    @Body() dto: UpsertDayDto,
  ) {
    return this.journal.upsert(userId, date, dto);
  }

  @Delete(':date')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('date') date: string) {
    return this.journal.remove(userId, date);
  }
}
