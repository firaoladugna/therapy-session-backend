import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';

@Injectable()
export class SummarizationService {
  private openai: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
    this.openai = new OpenAI({ apiKey });
  }

  async generateSummary(transcript: string): Promise<string> {
    try {
      const prompt = this.buildSummaryPrompt(transcript);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
        temperature: 0.7,
      });

      return response.choices[0].message.content || '';
    } catch (error) {
      throw new Error(`Summarization failed: ${error.message}`);
    }
  }

  private buildSummaryPrompt(transcript: string): string {
    return `Summarize the following therapy session transcript in 2-3 sentences, focusing on key topics discussed and any outcomes or action items. Be concise and professional.

Transcript:
${transcript}`;
  }
}
