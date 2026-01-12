import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateSessionDto {
  @IsNotEmpty()
  @IsString()
  filename: string;

  @IsNotEmpty()
  @IsString()
  original_filename: string;

  @IsNotEmpty()
  @IsString()
  audio_file_url: string;

  @IsOptional()
  @IsString()
  audio_file_type?: string;
}
