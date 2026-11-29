import { Type } from 'class-transformer';
import {
  ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';
import { MAX_RATE_LIMIT_PER_MINUTE, MIN_RATE_LIMIT_PER_MINUTE, PUBLIC_API_SCOPES, type PublicApiScope } from '../constants';

export class CreateApiKeyDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(PUBLIC_API_SCOPES, { each: true })
  scopes!: PublicApiScope[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(MIN_RATE_LIMIT_PER_MINUTE)
  @Max(MAX_RATE_LIMIT_PER_MINUTE)
  rateLimitPerMinute?: number;

  // Null or omitted means no automatic expiry; otherwise 1–365 days from creation.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  expiresInDays?: number | null;
}

