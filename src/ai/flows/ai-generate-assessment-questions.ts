'use server';

/**
 * @fileOverview A flow for generating assessment questions based on Course Learning Outcomes (CLOs).
 *
 * - generateAssessmentQuestions: A function that generates quiz/exam questions.
 * - GenerateAssessmentQuestionsInput: The input type for the function.
 * - GenerateAssessmentQuestionsOutput: The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const QuestionSchema = z.object({
  questionText: z.string().describe('The full text of the generated question.'),
  options: z.array(z.string()).optional().describe('An array of possible answers for multiple-choice questions.'),
  correctAnswer: z.string().describe('The correct answer for the question.'),
});

const GenerateAssessmentQuestionsInputSchema = z.object({
  cloDescription: z.string().describe('The description of the Course Learning Outcome (CLO) to base the questions on.'),
  questionType: z.enum(['multiple-choice', 'short-answer', 'true-false']).describe('The type of questions to generate.'),
  numQuestions: z.number().min(1).max(10).describe('The number of questions to generate.'),
  difficulty: z.enum(['easy', 'medium', 'hard']).describe('The difficulty level of the questions.'),
});
export type GenerateAssessmentQuestionsInput = z.infer<typeof GenerateAssessmentQuestionsInputSchema>;

const GenerateAssessmentQuestionsOutputSchema = z.object({
  questions: z.array(QuestionSchema).describe('An array of generated assessment questions.'),
});
export type GenerateAssessmentQuestionsOutput = z.infer<typeof GenerateAssessmentQuestionsOutputSchema>;


const generateAssessmentQuestionsPrompt = ai.definePrompt({
  name: 'generateAssessmentQuestionsPrompt',
  input: {schema: GenerateAssessmentQuestionsInputSchema},
  output: {schema: GenerateAssessmentQuestionsOutputSchema},
  prompt: `You are an expert curriculum designer and university instructor. Your task is to generate assessment questions for a university-level course.

  Generate {{{numQuestions}}} questions of type '{{{questionType}}}' at a '{{{difficulty}}}' difficulty level.

  The questions must directly assess a student's understanding of the following Course Learning Outcome (CLO):
  "{{{cloDescription}}}"

  For 'multiple-choice' questions, provide exactly four options and clearly indicate the correct answer.
  For 'short-answer' questions, provide a concise and accurate model answer.
  For 'true-false' questions, the question should be a statement and the correct answer should be 'True' or 'False'.

  Return the response in the specified JSON format.
  `,
});

const generateAssessmentQuestionsFlow = ai.defineFlow(
  {
    name: 'generateAssessmentQuestionsFlow',
    inputSchema: GenerateAssessmentQuestionsInputSchema,
    outputSchema: GenerateAssessmentQuestionsOutputSchema,
  },
  async input => {
    const {output} = await generateAssessmentQuestionsPrompt(input);
    return output!;
  }
);


export async function generateAssessmentQuestions(
  input: GenerateAssessmentQuestionsInput
): Promise<GenerateAssessmentQuestionsOutput> {
  return generateAssessmentQuestionsFlow(input);
}
