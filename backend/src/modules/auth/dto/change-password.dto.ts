import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1024)
  currentPassword!: string;

  // The password rule is checked by the service, which answers with the PASSWORD_RULE code.
  @IsString()
  @IsNotEmpty()
  @MaxLength(1024)
  newPassword!: string;
}
