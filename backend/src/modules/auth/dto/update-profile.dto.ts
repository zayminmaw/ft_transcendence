import { IsString, Matches, ValidateIf } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator';

// Only the display name: username and email are set by an admin (42 login matches accounts by email).
export class UpdateProfileDto {
  // The regex counts characters as the database column does; @MaxLength would miss an emoji's hidden variation
  // selector, and a name too long for the column would fail as a 500. U+2028/U+2029 (line and paragraph separators)
  // are not control characters, so they are excluded separately.
  @Trim()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(/^[^\p{Cc}\u2028\u2029]{0,64}$/u, { message: 'displayName must be one line of at most 64 characters' })
  displayName!: string | null;
}
