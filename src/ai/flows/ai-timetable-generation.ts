'use server';

/**
 * @fileOverview An AI flow for automatically generating a conflict-free university timetable.
 *
 * - generateTimetable - A function that orchestrates the timetable generation.
 * - GenerateTimetableInput - The input type for the function.
 * - GenerateTimetableOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TimetableEntrySchema = z.object({
  facultyId: z.string().describe("The UID of the faculty member teaching the class."),
  courseId: z.string().describe("A reference to the document in the 'courses' collection."),
  roomId: z.string().describe("A reference to the document in the 'rooms' collection."),
  day: z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]),
  timeSlot: z.string().describe("The time slot for the class (e.g., '09:00 - 10:00')."),
});

const GenerateTimetableInputSchema = z.object({
  block: z.string().describe('The scheduling block to generate a timetable for, in JSON format. This block contains the time slots to be filled.'),
  courses: z.string().describe('A JSON string representing all courses to be scheduled.'),
  rooms: z.string().describe('A JSON string representing all available rooms and their capacities.'),
  faculty: z.string().describe('A JSON string representing all available faculty members.'),
  studentCounts: z.string().describe('A JSON string mapping programs to their student counts, to ensure room capacity is not exceeded.'),
});
export type GenerateTimetableInput = z.infer<typeof GenerateTimetableInputSchema>;

const GenerateTimetableOutputSchema = z.object({
    timetable: z.array(TimetableEntrySchema).describe("An array of generated timetable entries."),
});
export type GenerateTimetableOutput = z.infer<typeof GenerateTimetableOutputSchema>;


const generateTimetablePrompt = ai.definePrompt({
  name: 'generateTimetablePrompt',
  input: {schema: GenerateTimetableInputSchema},
  output: {schema: GenerateTimetableOutputSchema},
  prompt: `You are an expert university scheduler AI. Your task is to generate a conflict-free weekly timetable for a given scheduling block.

  You will be provided with the following constraints as JSON data:
  1.  **Block**: The specific block to schedule, containing the required time slots and the courses assigned to faculty for this block.
  2.  **Courses**: A list of all courses with their details, including which program they belong to.
  3.  **Rooms**: A list of all available rooms with their seating capacities.
  4.  **Faculty**: A list of all faculty members.
  5.  **Student Counts**: The number of students in each program.

  Your goal is to create a timetable that adheres to the following rules:
  - **No Conflicts**: A faculty member cannot be in two different rooms at the same time. A room cannot host two different courses at the same time.
  - **Assign All Courses**: Every course assigned to the block must be scheduled exactly once within the available time slots.
  - **Respect Capacity**: The capacity of an assigned room must be greater than or equal to the number of students in the course's program.
  - **Utilize all Data**: Use the provided data to create the schedule.

  Data:
  - Block to schedule: {{{block}}}
  - Available Courses: {{{courses}}}
  - Available Rooms: {{{rooms}}}
  - Available Faculty: {{{faculty}}}
  - Student Count per Program: {{{studentCounts}}}

  Generate an array of timetable entries that represents the complete, conflict-free schedule. Return the result in the specified JSON format.
  `,
});

const generateTimetableFlow = ai.defineFlow(
  {
    name: 'generateTimetableFlow',
    inputSchema: GenerateTimetableInputSchema,
    outputSchema: GenerateTimetableOutputSchema,
  },
  async input => {
    const {output} = await generateTimetablePrompt(input);
    return output!;
  }
);


export async function generateTimetable(
  input: GenerateTimetableInput
): Promise<GenerateTimetableOutput> {
  return generateTimetableFlow(input);
}
