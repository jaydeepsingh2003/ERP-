// This file implements the Genkit flow for dynamic schedule adjustments based on real-time resource availability and student feedback.

'use server';

/**
 * @fileOverview Adjusts class and exam schedules dynamically using AI.
 *
 * - adjustSchedule - Adjusts schedules based on resource availability and feedback.
 * - AdjustScheduleInput - The input type for the adjustSchedule function.
 * - AdjustScheduleOutput - The return type for the adjustSchedule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdjustScheduleInputSchema = z.object({
  currentSchedule: z
    .string()
    .describe('The current schedule in JSON format.'),
  resourceAvailability: z
    .string()
    .describe('Real-time resource availability data in JSON format.'),
  studentFeedback: z
    .string()
    .describe('Student feedback data in JSON format.'),
});
export type AdjustScheduleInput = z.infer<typeof AdjustScheduleInputSchema>;

const AdjustScheduleOutputSchema = z.object({
  adjustedSchedule: z
    .string()
    .describe('The adjusted schedule in JSON format.'),
  reasoning: z
    .string()
    .describe('The AI reasoning behind the schedule adjustments.'),
});
export type AdjustScheduleOutput = z.infer<typeof AdjustScheduleOutputSchema>;

export async function adjustSchedule(
  input: AdjustScheduleInput
): Promise<AdjustScheduleOutput> {
  return adjustScheduleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'adjustSchedulePrompt',
  input: {schema: AdjustScheduleInputSchema},
  output: {schema: AdjustScheduleOutputSchema},
  prompt: `You are an AI scheduling assistant. You are provided the current schedule, real-time resource availability, and student feedback.

  Based on this information, adjust the schedule to optimize resource utilization and minimize scheduling conflicts. Provide a reasoning for the adjustments made.

  Current Schedule:
  {{currentSchedule}}

  Resource Availability:
  {{resourceAvailability}}

  Student Feedback:
  {{studentFeedback}}

  Return the adjusted schedule and your reasoning in JSON format adhering to the AdjustScheduleOutputSchema. Make sure to return valid JSON.
  `,
});

const adjustScheduleFlow = ai.defineFlow(
  {
    name: 'adjustScheduleFlow',
    inputSchema: AdjustScheduleInputSchema,
    outputSchema: AdjustScheduleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
