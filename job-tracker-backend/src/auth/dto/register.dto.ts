/* eslint-disable prettier/prettier */
import { IsEmail, IsString, MinLength, Length } from "class-validator"

export class RegisterDto {
  @IsEmail()
  email: string

  @IsString()
  @MinLength(6)
  password: string

  @IsString()
  @Length(2, 64)
  name: string
}
