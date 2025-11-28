'use server';

/**
 * @fileOverview A flow for generating personalized notifications using AI.
 *
 * - generatePersonalizedNotification - A function that generates a personalized notification based on user data and preferences.
 * - PersonalizedNotificationInput - The input type for the generatePersonalizedNotification function.
 * - PersonalizedNotificationOutput - The return type for the generatePersonalizedNotification function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedNotificationInputSchema = z.object({
  userId: z.string().describe('The ID of the user to generate the notification for.'),
  notificationType: z.string().describe('The type of notification (e.g., admission, attendance, OBE, block allocation, Alert).'),
  userData: z.record(z.any()).describe('User data, including notification preferences and interaction history.'),
  eventData: z.record(z.any()).describe('Event-specific data to include in the notification. For example, for an attendance alert, this could be { courseName: "CS101", attendanceRate: 72, threshold: 75 }'),
});
export type PersonalizedNotificationInput = z.infer<typeof PersonalizedNotificationInputSchema>;

const PersonalizedNotificationOutputSchema = z.object({
  title: z.string().describe('A short, descriptive title for the notification.'),
  message: z.string().describe('The full message body of the notification, personalized for the user.'),
  deliveryTime: z.string().describe('The optimal delivery time for the notification (ISO format).'),
  relevanceScore: z.number().describe('A score indicating the relevance of the notification to the user (0-1).'),
});
export type PersonalizedNotificationOutput = z.infer<typeof PersonalizedNotificationOutputSchema>;

const generatePersonalizedNotificationPrompt = ai.definePrompt({
  name: 'generatePersonalizedNotificationPrompt',
  input: {schema: PersonalizedNotificationInputSchema},
  output: {schema: PersonalizedNotificationOutputSchema},
  prompt: `You are an AI assistant specialized in generating notifications for a campus ERP system. Your goal is to be clear, concise, and helpful.

  Given the user data, notification type, and event data, generate a notification that is relevant and timely.

  Use the event data to construct a helpful message. For example, if the type is 'Alert' and the event data indicates low attendance, the message should clearly state the course and the attendance percentage.

  User ID: {{{userId}}}
  Notification Type: {{{notificationType}}}
  User Data: {{{userData}}}
  Event Data: {{{eventData}}}

  Output the title, a full message, delivery time (in ISO format), and a relevance score (0-1) for the notification.
  `,
});

const generatePersonalizedNotificationFlow = ai.defineFlow(
  {
    name: 'generatePersonalizedNotificationFlow',
    inputSchema: PersonalizedNotificationInputSchema,
    outputSchema: PersonalizedNotificationOutputSchema,
  },
  async input => {
    const {output} = await generatePersonalizedNotificationPrompt(input);
    return output!;
  }
);

export async function generatePersonalizedNotification(
  input: PersonalizedNotificationInput
): Promise<PersonalizedNotificationOutput> {
  return generatePersonalizedNotificationFlow(input);
}
