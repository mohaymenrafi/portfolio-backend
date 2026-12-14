import {
  ArrayMaxSize,
  IsArray,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/** What the daily-plan bot sends: its Discord payload plus plain fields. */
export class PutBriefDto {
  @IsString()
  @MaxLength(2000)
  content: string;

  // Discord embeds ({ title, description, color, footer }), shown as-is.
  @IsArray()
  @ArrayMaxSize(10)
  @IsObject({ each: true })
  embeds: Record<string, unknown>[];

  // The day's core checklist, for "Add to today's tasks".
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  tasks: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  goal?: string;
}
