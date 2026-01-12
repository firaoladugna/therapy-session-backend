export * from './session.entity';
export * from './session-details.entity';
export * from './session-vector.entity';
export * from './speaker-segment.entity';

export interface SessionWithDetails {
  id: string;
  therapist_id: string;
  filename: string;
  original_filename: string;
  audio_file_url: string;
  audio_file_type: string | null;
  status: 'pending' | 'transcribing' | 'summarizing' | 'vectorizing' | 'completed' | 'failed';
  upload_timestamp: Date;
  details?: {
    transcript: string | null;
    summary: string | null;
    speaker_count: number;
    speakers: any[] | null;
  };
  vector?: {
    embedding: number[] | null;
    vector_status: string;
  };
}
