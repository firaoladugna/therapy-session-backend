import { SpeakerSegment } from './speaker-segment.entity';

export interface SessionDetails {
  id: string;
  session_id: string;
  transcript: string | null;
  summary: string | null;
  speaker_count: number;
  speakers: SpeakerSegment[] | null;
}
