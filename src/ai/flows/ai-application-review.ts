'use server';

/**
 * @fileOverview This file defines a Genkit flow for AI-supported application review.
 *
 * It includes:
 * - `reviewApplication`: An async function to trigger the application review flow.
 * - `ReviewApplicationInput`: The TypeScript type definition for the input schema.
 * - `ReviewApplicationOutput`: The TypeScript type definition for the output schema.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ReviewApplicationInputSchema = z.object({
  applicationText: z
    .string()
    .describe('The complete text of the student application.'),
});
export type ReviewApplicationInput = z.infer<typeof ReviewApplicationInputSchema>;

const ReviewApplicationOutputSchema = z.object({
  overallScore: z
    .number()
    .describe(
      'An overall score of the application, from 0 to 100, with higher scores indicating a stronger application.'
    ),
  strengths: z
    .string()
    .describe('A summary of the applicant strengths based on the application.'),
  weaknesses: z
    .string()
    .describe('A summary of the applicant weaknesses based on the application.'),
  anomalies: z
    .string()
    .describe(
      'Any potential anomalies or red flags identified in the application, such as inconsistencies or suspicious information.'
    ),
  fraudRisk: z
    .string()
    .describe(
      'A determination of whether or not the application is likely to be fraudulent or not.'
    ),
});
export type ReviewApplicationOutput = z.infer<typeof ReviewApplicationOutputSchema>;

export async function reviewApplication(
  input: ReviewApplicationInput
): Promise<ReviewApplicationOutput> {
  return reviewApplicationFlow(input);
}

const reviewApplicationPrompt = ai.definePrompt({
  name: 'reviewApplicationPrompt',
  input: {schema: ReviewApplicationInputSchema},
  output: {schema: ReviewApplicationOutputSchema},
  prompt: `You are an AI application reviewer. Please analyze the following student application and provide an overall score, identify strengths and weaknesses, detect any anomalies, and assess the fraud risk.

Application Text: {{{applicationText}}}

Ensure that you return a response that adheres to the schema and description given in the ReviewApplicationOutputSchema. Focus on actionable anomalies and high-risk fraudulent behavior that can be easily followed up on by university admission staff.
`,
});

const reviewApplicationFlow = ai.defineFlow(
  {
    name: 'reviewApplicationFlow',
    inputSchema: ReviewApplicationInputSchema,
    outputSchema: ReviewApplicationOutputSchema,
  },
  async input => {
    const {output} = await reviewApplicationPrompt(input);
    return output!;
  }
);
