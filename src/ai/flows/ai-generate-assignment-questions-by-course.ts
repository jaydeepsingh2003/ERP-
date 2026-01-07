'use server';

/**
 * @fileOverview A flow for generating assignment questions based on course, semester, and branch.
 *
 * - generateAssignmentQuestionsByCourse: A function that generates assignment questions.
 * - GenerateAssignmentQuestionsByCourseInput: The input type for the function.
 * - GenerateAssignmentQuestionsByCourseOutput: The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const QuestionSchema = z.object({
  questionText: z.string().describe('The full text of the generated question.'),
  options: z.array(z.string()).optional().describe('An array of possible answers for multiple-choice questions.'),
  correctAnswer: z.string().describe('The correct answer for the question.'),
});

const GenerateAssignmentQuestionsByCourseInputSchema = z.object({
  course: z.string().describe('The name of the course.'),
  semester: z.string().describe('The semester for which the assignment is intended.'),
  branch: z.string().describe('The branch or department the course belongs to (e.g., Computer Science).'),
  syllabusText: z.string().describe('The text content of the course syllabus.'),
});
export type GenerateAssignmentQuestionsByCourseInput = z.infer<typeof GenerateAssignmentQuestionsByCourseInputSchema>;

const GenerateAssignmentQuestionsByCourseOutputSchema = z.object({
  questions: z.array(QuestionSchema).describe('An array of generated assignment questions.'),
});
export type GenerateAssignmentQuestionsByCourseOutput = z.infer<typeof GenerateAssignmentQuestionsByCourseOutputSchema>;


const generateAssignmentQuestionsByCoursePrompt = ai.definePrompt({
  name: 'generateAssignmentQuestionsByCoursePrompt',
  input: {schema: GenerateAssignmentQuestionsByCourseInputSchema},
  output: {schema: GenerateAssignmentQuestionsByCourseOutputSchema},
  prompt: `You are an expert university instructor. Your task is to generate a set of 5 diverse assignment questions for a university-level course based on the provided syllabus.

  The assignment is for the following context:
  - Course: {{{course}}}
  - Semester: {{{semester}}}
  - Branch: {{{branch}}}
  
  Use the following syllabus content as the primary source for generating questions:
  --- SYLLABUS START ---
  {{{syllabusText}}}
  --- SYLLABUS END ---

  Generate a mix of multiple-choice, short-answer, and true-false questions that are appropriate for the specified course and directly relate to the syllabus content.

  For 'multiple-choice' questions, provide exactly four options and clearly indicate the correct answer.
  For 'short-answer' questions, provide a concise and accurate model answer.
  For 'true-false' questions, the question should be a statement and the correct answer should be 'True' or 'False'.

  Return the response in the specified JSON format.
  `,
});

const generateAssignmentQuestionsByCourseFlow = ai.defineFlow(
  {
    name: 'generateAssignmentQuestionsByCourseFlow',
    inputSchema: GenerateAssignmentQuestionsByCourseInputSchema,
    outputSchema: GenerateAssignmentQuestionsByCourseOutputSchema,
  },
  async input => {
    const {output} = await generateAssignmentQuestionsByCoursePrompt(input);
    return output!;
  }
);


export async function generateAssignmentQuestionsByCourse(
  input: GenerateAssignmentQuestionsByCourseInput
): Promise<GenerateAssignmentQuestionsByCourseOutput> {
  return generateAssignmentQuestionsByCourseFlow(input);
}
