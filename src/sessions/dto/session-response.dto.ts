import { SpeakerSegment } from '../entities/speaker-segment.entity';

export class SessionResponseDto {
  id: string;
  therapist_id: string;
  filename: string;
  original_filename: string;
  audio_file_url: string;
  audio_file_type: string | null;
  status: string;
  upload_timestamp: Date;
  transcript: string | null;
  summary: string | null;
  speakers: SpeakerSegment[] | null;
  speaker_count: number;
  vector_status: string;
  embedding: number[] | null;
}
