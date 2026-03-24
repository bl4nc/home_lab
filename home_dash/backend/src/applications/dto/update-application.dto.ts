import { IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class UpdateApplicationDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  iconUrl?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false })
  localUrl?: string | null;

  @IsOptional()
  @IsUrl({ require_tld: false })
  externalUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string | null;
}
