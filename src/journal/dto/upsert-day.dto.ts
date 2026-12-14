import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class PlanItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  text: string;

  @IsOptional()
  @IsBoolean()
  done?: boolean;
}

// Every field is optional: the plan and the review are saved at different
// times of day, and a save only touches the fields it sends.
// Send null to clear a field.
export class UpsertDayDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  intention?: string | null;

  @IsOptional()
  @IsString()
  review?: string | null;

  @IsOptional()
  @IsString()
  mistakes?: string | null;

  @IsOptional()
  @IsString()
  improvements?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  focus?: number | null;

  @IsOptional()
  @IsString()
  shareDraft?: string | null;

  // When sent, replaces the day's whole task list (order is kept).
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => PlanItemDto)
  items?: PlanItemDto[];
}
