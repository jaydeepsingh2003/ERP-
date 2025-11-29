'use server';

/**
 * @fileOverview A flow for analyzing curriculum to find gaps and overlaps.
 *
 * - analyzeCurriculum: A function that identifies which Program Outcomes (POs) are not
 *   adequately covered and which concepts are taught redundantly.
 * - AnalyzeCurriculumInput: The input type for the function.
 * - AnalyzeCurriculumOutput: The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GapSchema = z.object({
  programOutcome: z.string().describe('The Program Outcome (PO) that is not adequately covered.'),
  reason: z.string().describe('An explanation of why this PO is considered a gap.'),
});

const OverlapSchema = z.object({
  overlappingConcept: z.string().describe('The concept or topic that is being taught in multiple courses.'),
  courses: z.array(z.string()).describe('A list of course codes where the overlap occurs.'),
  recommendation: z.string().describe('A suggestion on how to resolve the overlap.'),
});

const AnalyzeCurriculumInputSchema = z.object({
  programOutcomes: z.string().describe('A JSON string representing the list of Program Outcomes (POs).'),
  courses: z.string().describe('A JSON string representing the list of all courses, including their Course Learning Outcomes (CLOs) and how they map to POs.'),
});
export type AnalyzeCurriculumInput = z.infer<typeof AnalyzeCurriculumInputSchema>;

const AnalyzeCurriculumOutputSchema = z.object({
  gaps: z.array(GapSchema).describe('A list of identified gaps in the curriculum where POs are not met.'),
  overlaps: z.array(OverlapSchema).describe('A list of identified overlaps where concepts are taught redundantly.'),
  summary: z.string().describe('A high-level summary of the overall health of the curriculum.'),
});
export type AnalyzeCurriculumOutput = z.infer<typeof AnalyzeCurriculumOutputSchema>;


const analyzeCurriculumPrompt = ai.definePrompt({
  name: 'analyzeCurriculumPrompt',
  input: {schema: AnalyzeCurriculumInputSchema},
  output: {schema: AnalyzeCurriculumOutputSchema},
  prompt: `You are an expert in academic curriculum design and Outcome-Based Education (OBE). Your task is to perform a gap and overlap analysis of a university's curriculum.

  You will be provided with:
  1. A list of Program Outcomes (POs).
  2. A list of all available courses, each with its own set of Course Learning Outcomes (CLOs). Each CLO is mapped to one or more POs.

  Your analysis should identify:
  - GAPS: Any Program Outcome that is not sufficiently covered by the CLOs of the available courses.
  - OVERLAPS: Any concept or outcome that is being taught in multiple courses, leading to redundancy.

  Program Outcomes (POs):
  {{{programOutcomes}}}

  Courses and their CLO-to-PO mappings:
  {{{courses}}}

  Return your analysis in the specified JSON format, providing a clear summary, a list of gaps, and a list of overlaps with actionable recommendations.
  `,
});

const analyzeCurriculumFlow = ai.defineFlow(
  {
    name: 'analyzeCurriculumFlow',
    inputSchema: AnalyzeCurriculumInputSchema,
    outputSchema: AnalyzeCurriculumOutputSchema,
  },
  async input => {
    const {output} = await analyzeCurriculumPrompt(input);
    return output!;
  }
);


export async function analyzeCurriculum(
  input: AnalyzeCurriculumInput
): Promise<AnalyzeCurriculumOutput> {
  return analyzeCurriculumFlow(input);
}
