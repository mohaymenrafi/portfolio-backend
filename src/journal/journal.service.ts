import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertDayDto } from './dto/upsert-day.dto';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-14" -> Date at UTC midnight (what a Postgres DATE maps to). */
export function parseDay(value: string): Date {
  if (!ISO_DATE.test(value)) {
    throw new BadRequestException('Date must be YYYY-MM-DD');
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException(`Invalid date "${value}"`);
  }
  return date;
}

const toKey = (d: Date) => d.toISOString().slice(0, 10);

const includeItems = { items: { orderBy: { position: 'asc' as const } } };

@Injectable()
export class JournalService {
  constructor(private readonly prisma: PrismaService) {}

  /** Days in [to - days + 1, to], newest first. */
  findRange(userId: string, to: string | undefined, days = 30) {
    const end = to ? parseDay(to) : parseDay(toKey(new Date()));
    const start = new Date(end.getTime() - (days - 1) * DAY_MS);
    return this.prisma.dayLog.findMany({
      where: { userId, date: { gte: start, lte: end } },
      orderBy: { date: 'desc' },
      include: includeItems,
    });
  }

  /** The day's entry, or null if nothing has been written for it yet. */
  findOne(userId: string, day: string) {
    return this.prisma.dayLog.findUnique({
      where: { userId_date: { userId, date: parseDay(day) } },
      include: includeItems,
    });
  }

  async upsert(userId: string, day: string, dto: UpsertDayDto) {
    const date = parseDay(day);
    const { items, ...fields } = dto;

    const rows = items?.map((item, position) => ({
      text: item.text.trim(),
      done: item.done ?? false,
      position,
    }));

    // One nested write instead of an interactive transaction with separate
    // upsert / delete / insert / re-read calls. Prisma still runs it
    // atomically, with fewer round trips to the database.
    return this.prisma.dayLog.upsert({
      where: { userId_date: { userId, date } },
      create: {
        userId,
        date,
        ...fields,
        items: rows?.length ? { create: rows } : undefined,
      },
      update: {
        ...fields,
        items: rows ? { deleteMany: {}, create: rows } : undefined,
      },
      include: includeItems,
    });
  }

  /** Tick or untick one task, without rewriting the day's whole list. */
  async setItemDone(userId: string, itemId: number, done: boolean) {
    const { count } = await this.prisma.planItem.updateMany({
      where: { id: itemId, dayLog: { userId } },
      data: { done },
    });
    if (!count) throw new NotFoundException(`Task #${itemId} not found`);
    return { id: itemId, done };
  }

  async remove(userId: string, day: string) {
    await this.prisma.dayLog.deleteMany({
      where: { userId, date: parseDay(day) },
    });
  }

  /**
   * Accountability numbers for the window ending on `to`.
   * A day "counts" once it has a plan; a plan with no review is the
   * clearest sign of a day that slipped.
   */
  async stats(userId: string, to: string | undefined, days = 30) {
    const end = to ? parseDay(to) : parseDay(toKey(new Date()));
    const logs = await this.findRange(userId, toKey(end), days);
    const byDay = new Map(logs.map((l) => [toKey(l.date), l]));

    const series: {
      date: string;
      planned: number;
      done: number;
      focus: number | null;
      reviewed: boolean;
    }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = toKey(new Date(end.getTime() - i * DAY_MS));
      const log = byDay.get(key);
      series.push({
        date: key,
        planned: log?.items.length ?? 0,
        done: log?.items.filter((it) => it.done).length ?? 0,
        focus: log?.focus ?? null,
        reviewed: Boolean(log?.review?.trim()),
      });
    }

    const planned = series.reduce((n, d) => n + d.planned, 0);
    const done = series.reduce((n, d) => n + d.done, 0);
    const focusValues = series.flatMap((d) => (d.focus ? [d.focus] : []));
    const todayKey = toKey(end);

    // Streak of reviewed days, counting back from today. Today not being
    // reviewed yet doesn't break it: the day isn't over.
    let streak = 0;
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].reviewed) streak++;
      else if (series[i].date === todayKey) continue;
      else break;
    }

    return {
      days,
      to: todayKey,
      daysPlanned: series.filter((d) => d.planned > 0).length,
      daysReviewed: series.filter((d) => d.reviewed).length,
      // Planned but never reviewed (today excluded: still in progress).
      unreviewed: series
        .filter((d) => d.planned > 0 && !d.reviewed && d.date !== todayKey)
        .map((d) => d.date),
      tasksPlanned: planned,
      tasksDone: done,
      completionRate: planned ? Math.round((done / planned) * 100) : null,
      averageFocus: focusValues.length
        ? Math.round(
            (focusValues.reduce((a, b) => a + b, 0) / focusValues.length) * 10,
          ) / 10
        : null,
      reviewStreak: streak,
      series,
    };
  }
}
