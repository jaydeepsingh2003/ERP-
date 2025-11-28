'use server';

/**
 * @fileOverview An AI agent for predicting student attendance patterns.
 *
 * - predictAttendance - A function that handles the attendance prediction process.
 * - PredictAttendanceInput - The input type for the predictAttendance function.
 * - PredictAttendanceOutput - The return type for the predictAttendance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PredictAttendanceInputSchema = z.object({
  studentId: z.string().describe('The unique identifier for the student.'),
  courseId: z.string().describe('The unique identifier for the course.'),
  attendanceRecords: z
    .string()
    .describe(
      'A string containing the historical attendance records of the student for the course.'
    ),
  recentGrades: z
    .string()
    .optional()
    .describe('The recent grades of the student in the course, if available.'),
  engagementMetrics: z
    .string()
    .optional()
    .describe(
      'Metrics indicating student engagement in the course, such as participation in online forums.'
    ),
});
export type PredictAttendanceInput = z.infer<typeof PredictAttendanceInputSchema>;

const PredictAttendanceOutputSchema = z.object({
  predictedAttendanceRate: z
    .number()
    .describe(
      'The predicted attendance rate for the student in the course (0 to 1).' // Changed to number
    ),
  riskFactors: z.string().describe('The factors contributing to the predicted attendance.'),
  recommendations: z
    .string()
    .describe(
      'Recommendations for faculty to support the student and improve attendance.'
    ),
});
export type PredictAttendanceOutput = z.infer<typeof PredictAttendanceOutputSchema>;

export async function predictAttendance(input: PredictAttendanceInput): Promise<PredictAttendanceOutput> {
  return predictAttendanceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'predictAttendancePrompt',
  input: {schema: PredictAttendanceInputSchema},
  output: {schema: PredictAttendanceOutputSchema},
  prompt: `You are an AI assistant specializing in predicting student attendance patterns and providing recommendations for faculty support.

  Analyze the provided student information to predict their attendance rate, identify risk factors, and suggest recommendations.

  Student ID: {{{studentId}}}
  Course ID: {{{courseId}}}
  Attendance Records: {{{attendanceRecords}}}
  Recent Grades: {{{recentGrades}}}
  Engagement Metrics: {{{engagementMetrics}}}

  Based on this information, predict the student's attendance rate as a decimal between 0 and 1 (e.g., 0.85 for 85%).  Also explain the risk factors (if any), and provide recommendations for how faculty can help the student improve their attendance. Return all information in the defined JSON schema.
  `,
});

const predictAttendanceFlow = ai.defineFlow(
  {
    name: 'predictAttendanceFlow',
    inputSchema: PredictAttendanceInputSchema,
    outputSchema: PredictAttendanceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
