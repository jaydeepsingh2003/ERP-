
'use server';

// This is a placeholder for a real SMS sending service.
// In a production application, you would replace this with a service like
// Twilio, Vonage, or AWS SNS.

interface WelcomeSmsProps {
    to: string; // Phone number
    name: string;
    username: string; // email
    password: string; // This is a temporary password
}

export async function sendWelcomeSms({ to, name, username, password }: WelcomeSmsProps) {
    
    //
    // --- Integration Point for Real SMS Service ---
    //
    // Example using a hypothetical SMS provider:
    //
    // import { SmsClient } from 'some-sms-provider';
    // const client = new SmsClient(process.env.SMS_API_KEY);
    //
    // await client.send({
    //   to: to,
    //   from: '+15551234567', // Your service's phone number
    //   body: `
    //     Welcome to CampusConnect, ${name}! Your account has been created.
    //     Username: ${username}
    //     Temp Password: ${password}
    //     Please log in and change your password.
    //   `
    // });
    //

    // For now, we will just log the details to the console as a simulation.
    // This keeps the credentials visible for you during development.
    console.log(`
        ---- SMS SIMULATION (would be sent to ${to}) ----
        
        Welcome to CampusConnect, ${name}! Your account has been created.
        Username: ${username}
        Temp Password: ${password}
        Please log in and change your password.
        ----------------------------------------------------
    `);

    // We use a promise to simulate the async nature of an API call
    return Promise.resolve();
}
