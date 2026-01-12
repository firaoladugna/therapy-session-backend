import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { SpeakerSegment } from '../sessions/entities/speaker-segment.entity';

@Injectable()
export class TranscriptionService {
  private openai: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
    this.openai = new OpenAI({ apiKey });
  }

  async transcribeWithDiarization(fileUrl: string): Promise<{
    transcript: string;
    speakers: SpeakerSegment[];
  }> {
    try {
      // Fetch the audio file from URL
      const audioResponse = await fetch(fileUrl);
      if (!audioResponse.ok) {
        throw new Error(`Failed to fetch audio file: ${audioResponse.statusText}`);
      }
      
      // Get the audio data as a buffer
      const audioArrayBuffer = await audioResponse.arrayBuffer();
      const audioBuffer = Buffer.from(audioArrayBuffer);

      // Create a File object for OpenAI SDK
      // In Node.js 18+, we can use the global File API
      // For compatibility, we'll create a File-like object
      const audioFile = new File([audioBuffer], 'audio.mp3', {
        type: audioResponse.headers.get('content-type') || 'audio/mpeg',
      });

      // Use Whisper API for transcription
      const response = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment'],
      });

      // Parse response to extract transcript and speaker segments
      const transcript = response.text;
      const speakers = this.parseSpeakerSegments(response);

      return { transcript, speakers };
    } catch (error) {
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  private parseSpeakerSegments(response: any): SpeakerSegment[] {
    // Whisper API with verbose_json returns segments with timestamps
    // Note: Whisper doesn't provide speaker labels by default
    // For MVP, we'll create segments and label them as "Speaker 1" and "Speaker 2"
    // In production, we would use AssemblyAI or Deepgram for better diarization

    if (!response.segments || response.segments.length === 0) {
      return [];
    }

    const segments: SpeakerSegment[] = [];
    let speakerIndex = 0;

    for (const segment of response.segments) {
      // Alternate between speakers for MVP (simple approach)
      // In production, use a proper diarization service
      const speaker = `Speaker ${(speakerIndex % 2) + 1}`;

      segments.push({
        speaker,
        start: segment.start,
        end: segment.end,
        text: segment.text,
      });

      speakerIndex++;
    }

    return segments;
  }
}
