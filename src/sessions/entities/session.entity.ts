export interface Session {
  id: string;
  therapist_id: string;
  filename: string;
  original_filename: string;
  audio_file_url: string;
  audio_file_type: string | null;
  status: 'pending' | 'transcribing' | 'summarizing' | 'vectorizing' | 'completed' | 'failed';
  upload_timestamp: Date;
}
