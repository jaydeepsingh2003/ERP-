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
  notificationType: z.string().describe('The type of notification (e.g., admission, attendance, OBE, block allocation).'),
  userData: z.record(z.any()).describe('User data, including notification preferences and interaction history.'),
  eventData: z.record(z.any()).describe('Event-specific data to include in the notification.'),
});
export type PersonalizedNotificationInput = z.infer<typeof PersonalizedNotificationInputSchema>;

const PersonalizedNotificationOutputSchema = z.object({
  title: z.string().describe('The title of the notification.'),
  body: z.string().describe('The body of the notification, personalized for the user.'),
  deliveryTime: z.string().describe('The optimal delivery time for the notification (ISO format).'),
  relevanceScore: z.number().describe('A score indicating the relevance of the notification to the user (0-1).'),
});
export type PersonalizedNotificationOutput = z.infer<typeof PersonalizedNotificationOutputSchema>;

const generatePersonalizedNotificationPrompt = ai.definePrompt({
  name: 'generatePersonalizedNotificationPrompt',
  input: {schema: PersonalizedNotificationInputSchema},
  output: {schema: PersonalizedNotificationOutputSchema},
  prompt: `You are an AI assistant specialized in generating personalized notifications for a campus ERP system.

  Given the user data, notification type, and event data, generate a notification that is relevant and timely.

  Consider the user's notification preferences and interaction history to personalize the notification content and determine the optimal delivery time.

  User ID: {{{userId}}}
  Notification Type: {{{notificationType}}}
  User Data: {{{userData}}}
  Event Data: {{{eventData}}}

  Output the title, body, delivery time (in ISO format), and a relevance score (0-1) for the notification.

  Ensure that the notification is concise, informative, and actionable.

  Remember the primary color is Deep indigo (#3F51B5) to evoke trust, stability, and intellect associated with educational institutions.
  Background color is Light gray (#F5F5F5), almost white, to ensure a clean and focused interface.
  Accent color is Teal (#009688), used sparingly for CTAs and important interactive elements, adds a touch of modernity and energy.
  Body and headline font is 'Inter' (sans-serif) for a modern, neutral, and readable text across all sections.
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
