'use server';

/**
 * @fileOverview Recommends personalized learning paths based on student performance and learning style.
 *
 * - getPersonalizedLearningPath - A function that recommends a personalized learning path for a student.
 * - PersonalizedLearningPathInput - The input type for the getPersonalizedLearningPath function.
 * - PersonalizedLearningPathOutput - The return type for the getPersonalizedLearningPath function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedLearningPathInputSchema = z.object({
  studentId: z.string().describe('The unique identifier of the student.'),
  performanceData: z.string().describe('The student performance data in various subjects.'),
  learningStyle: z.string().describe('The preferred learning style of the student (e.g., visual, auditory, kinesthetic).'),
});
export type PersonalizedLearningPathInput = z.infer<typeof PersonalizedLearningPathInputSchema>;

const PersonalizedLearningPathOutputSchema = z.object({
  recommendedPath: z.string().describe('A description of a path of learning recommended.'),
  reasoning: z.string().describe('Explanation of why the path was chosen.'),
});
export type PersonalizedLearningPathOutput = z.infer<typeof PersonalizedLearningPathOutputSchema>;

export async function getPersonalizedLearningPath(input: PersonalizedLearningPathInput): Promise<PersonalizedLearningPathOutput> {
  return personalizedLearningPathFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedLearningPathPrompt',
  input: {schema: PersonalizedLearningPathInputSchema},
  output: {schema: PersonalizedLearningPathOutputSchema},
  prompt: `You are an AI learning path recommender.

  Based on the student's performance data and learning style, recommend a personalized learning path.

  Student ID: {{{studentId}}}
  Performance Data: {{{performanceData}}}
  Learning Style: {{{learningStyle}}}

  Reasoning:
  Explain why you chose the learning path, referencing the student's performance data and learning style.

  Recommended Learning Path:`,
});

const personalizedLearningPathFlow = ai.defineFlow(
  {
    name: 'personalizedLearningPathFlow',
    inputSchema: PersonalizedLearningPathInputSchema,
    outputSchema: PersonalizedLearningPathOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
