import { Module } from '@nestjs/common';
import { TranscriptionService } from './transcription.service';
import { SummarizationService } from './summarization.service';
import { EmbeddingService } from './embedding.service';

@Module({
  providers: [TranscriptionService, SummarizationService, EmbeddingService],
  exports: [TranscriptionService, SummarizationService, EmbeddingService],
})
export class OpenAIModule {}
