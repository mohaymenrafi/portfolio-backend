import { IsBoolean } from 'class-validator';

export class SetDoneDto {
  @IsBoolean()
  done: boolean;
}
