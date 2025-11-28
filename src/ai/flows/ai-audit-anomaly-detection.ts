'use server';

/**
 * @fileOverview AI-powered anomaly detection for user audit logs.
 *
 * - detectAuditAnomaly - Analyzes audit logs to identify suspicious activities.
 * - DetectAuditAnomalyInput - The input type for the detectAuditAnomaly function, expects user audit logs.
 * - DetectAuditAnomalyOutput - The return type for the detectAuditAnomaly function, returns anomaly scores and explanations.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectAuditAnomalyInputSchema = z.object({
  auditLogs: z.string().describe('User audit logs in JSON format.'),
});

export type DetectAuditAnomalyInput = z.infer<typeof DetectAuditAnomalyInputSchema>;

const DetectAuditAnomalyOutputSchema = z.object({
  isAnomalous: z.boolean().describe('Whether or not the audit logs are anomalous.'),
  anomalyScore: z.number().describe('A score indicating the severity of the anomaly.'),
  explanation: z.string().describe('Explanation of why the activity is considered anomalous.'),
});

export type DetectAuditAnomalyOutput = z.infer<typeof DetectAuditAnomalyOutputSchema>;

export async function detectAuditAnomaly(input: DetectAuditAnomalyInput): Promise<DetectAuditAnomalyOutput> {
  return detectAuditAnomalyFlow(input);
}

const detectAuditAnomalyPrompt = ai.definePrompt({
  name: 'detectAuditAnomalyPrompt',
  input: {schema: DetectAuditAnomalyInputSchema},
  output: {schema: DetectAuditAnomalyOutputSchema},
  prompt: `You are an expert security analyst specializing in detecting anomalies in user activity logs.

  Analyze the following audit logs to identify any suspicious or unusual behavior.

  Audit Logs:
  {{auditLogs}}

  Based on your analysis, determine if the activity is anomalous and provide an anomaly score (0-1, higher is more anomalous) and a detailed explanation.
  Set isAnomalous to true or false.
`,
});

const detectAuditAnomalyFlow = ai.defineFlow(
  {
    name: 'detectAuditAnomalyFlow',
    inputSchema: DetectAuditAnomalyInputSchema,
    outputSchema: DetectAuditAnomalyOutputSchema,
  },
  async input => {
    const {output} = await detectAuditAnomalyPrompt(input);
    return output!;
  }
);
