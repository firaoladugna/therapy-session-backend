import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SessionsService } from './sessions.service';
import { UploadSessionResponseDto } from './dto/upload-session-response.dto';
import { SessionResponseDto } from './dto/session-response.dto';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadSession(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UploadSessionResponseDto> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    try {
      return await this.sessionsService.createSession(file);
    } catch (error) {
      throw new BadRequestException(
        error.message || 'Failed to upload session',
      );
    }
  }

  @Get(':id')
  async getSession(@Param('id') id: string): Promise<SessionResponseDto> {
    return this.sessionsService.getSession(id);
  }

  @Get()
  async getAllSessions(): Promise<SessionResponseDto[]> {
    return this.sessionsService.getAllSessions();
  }
}
