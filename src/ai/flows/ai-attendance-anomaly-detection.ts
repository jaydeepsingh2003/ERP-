'use server';

/**
 * @fileOverview AI-powered anomaly detection for user attendance logs.
 *
 * - detectAttendanceAnomaly - Analyzes attendance logs to identify suspicious activities.
 * - DetectAttendanceAnomalyInput - The input type for the detectAttendanceAnomaly function, expects user attendance logs.
 * - DetectAttendanceAnomalyOutput - The return type for the detectAttendanceAnomaly function, returns anomaly scores and explanations.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectAttendanceAnomalyInputSchema = z.object({
  attendanceLogs: z.string().describe('User attendance logs in JSON format.'),
});

export type DetectAttendanceAnomalyInput = z.infer<typeof DetectAttendanceAnomalyInputSchema>;

const DetectAttendanceAnomalyOutputSchema = z.object({
  isAnomalous: z.boolean().describe('Whether or not the attendance logs are anomalous.'),
  anomalyScore: z.number().describe('A score indicating the severity of the anomaly (0-1).'),
  explanation: z.string().describe('Explanation of why the activity is considered anomalous. Look for sudden drops in class attendance, a student being absent from all classes, or unusually high attendance for a historically low-attended class.'),
});

export type DetectAttendanceAnomalyOutput = z.infer<typeof DetectAttendanceAnomalyOutputSchema>;

export async function detectAttendanceAnomaly(input: DetectAttendanceAnomalyInput): Promise<DetectAttendanceAnomalyOutput> {
  return detectAttendanceAnomalyFlow(input);
}

const detectAttendanceAnomalyPrompt = ai.definePrompt({
  name: 'detectAttendanceAnomalyPrompt',
  input: {schema: DetectAttendanceAnomalyInputSchema},
  output: {schema: DetectAttendanceAnomalyOutputSchema},
  prompt: `You are an expert security analyst specializing in detecting anomalies in student attendance logs.

  Analyze the following attendance logs to identify any suspicious or unusual behavior. Pay close attention to:
  1. A sudden drop in attendance for an entire class.
  2. A student who is suddenly absent from all their classes on a given day.
  3. Unusually high attendance marked for a class that has historically low attendance.

  Attendance Logs:
  {{attendanceLogs}}

  Based on your analysis, determine if the activity is anomalous and provide an anomaly score (0-1, higher is more anomalous) and a detailed explanation.
  Set isAnomalous to true or false.
`,
});

const detectAttendanceAnomalyFlow = ai.defineFlow(
  {
    name: 'detectAttendanceAnomalyFlow',
    inputSchema: DetectAttendanceAnomalyInputSchema,
    outputSchema: DetectAttendanceAnomalyOutputSchema,
  },
  async input => {
    const {output} = await detectAttendanceAnomalyPrompt(input);
    return output!;
  }
);
