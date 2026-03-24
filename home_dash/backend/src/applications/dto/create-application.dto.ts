import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class CreateApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  iconUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  localUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  externalUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;
}
