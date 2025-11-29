'use server';

/**
 * @fileOverview Detects scheduling conflicts using AI.
 *
 * - detectScheduleConflicts - Analyzes schedules to find double-bookings or other issues.
 * - DetectScheduleConflictsInput - The input type for the function.
 * - DetectScheduleConflictsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ConflictSchema = z.object({
  type: z.string().describe('The type of conflict, e.g., "Room Double-Booking".'),
  details: z.string().describe('A detailed description of the conflict, including which room, slot, and courses are involved.'),
  conflictingItems: z.array(z.string()).describe('A list of the items that are in conflict (e.g., course codes or faculty names).'),
});

const DetectScheduleConflictsInputSchema = z.object({
  blocks: z.string().describe('A JSON string representing the array of scheduling blocks.'),
  rooms: z.string().describe('A JSON string representing the array of available rooms.'),
  courses: z.string().describe('A JSON string representing the array of courses.'),
});
export type DetectScheduleConflictsInput = z.infer<typeof DetectScheduleConflictsInputSchema>;

const DetectScheduleConflictsOutputSchema = z.object({
  hasConflicts: z.boolean().describe('A boolean indicating whether any conflicts were found.'),
  conflicts: z.array(ConflictSchema).describe('An array of all detected scheduling conflicts.'),
  summary: z.string().describe('A high-level summary of the conflict check.'),
});
export type DetectScheduleConflictsOutput = z.infer<typeof DetectScheduleConflictsOutputSchema>;


const detectConflictsPrompt = ai.definePrompt({
  name: 'detectConflictsPrompt',
  input: {schema: DetectScheduleConflictsInputSchema},
  output: {schema: DetectScheduleConflictsOutputSchema},
  prompt: `You are an expert university scheduler. Your task is to identify scheduling conflicts from the provided data.

  You will be given JSON data for scheduling blocks, rooms, and courses. A block contains time slots and room assignments for courses.

  Analyze the provided data to find conflicts, primarily focusing on:
  1.  **Room Double-Booking**: The same room being assigned to two different courses during the same time slot within the same block.

  Blocks Data:
  {{{blocks}}}

  Rooms Data:
  {{{rooms}}}

  Courses Data:
  {{{courses}}}

  Carefully check all blocks and their room assignments against their time slots. If a room is used by more than one course in the same time slot in any block, it is a conflict.

  Return your findings in the specified JSON format. If there are no conflicts, the 'conflicts' array should be empty and 'hasConflicts' should be false.
  `,
});

const detectScheduleConflictsFlow = ai.defineFlow(
  {
    name: 'detectScheduleConflictsFlow',
    inputSchema: DetectScheduleConflictsInputSchema,
    outputSchema: DetectScheduleConflictsOutputSchema,
  },
  async input => {
    const {output} = await detectConflictsPrompt(input);
    return output!;
  }
);


export async function detectScheduleConflicts(
  input: DetectScheduleConflictsInput
): Promise<DetectScheduleConflictsOutput> {
  return detectScheduleConflictsFlow(input);
}
