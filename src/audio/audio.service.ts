import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AudioService {
  private readonly MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
  private readonly ALLOWED_MIME_TYPES = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/m4a',
    'audio/webm',
    'audio/ogg',
  ];

  constructor(private readonly supabaseService: SupabaseService) {}

  async validateAudioFile(file: Express.Multer.File): Promise<boolean> {
    if (!file) {
      throw new Error('No file provided');
    }

    if (file.size > this.MAX_FILE_SIZE) {
      throw new Error(`File size exceeds maximum of ${this.MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    if (!this.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new Error(
        `Invalid file type. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    return true;
  }

  async uploadAudioFile(file: Express.Multer.File): Promise<string> {
    await this.validateAudioFile(file);

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${timestamp}-${file.originalname}`;
    const path = `sessions/${filename}`;

    // Upload to Supabase Storage
    const fileUrl = await this.supabaseService.uploadFile(
      'audio-files', // bucket name
      path,
      file.buffer,
      file.mimetype,
    );

    return fileUrl;
  }
}
