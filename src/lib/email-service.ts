
'use server';

// This is a placeholder for a real email sending service.
// In a production application, you would replace this with a service like
// SendGrid, Resend, Nodemailer, or AWS SES.

interface WelcomeEmailProps {
    to: string;
    name: string;
    program: string;
    username: string;
    password: string; // This is a temporary password
}

export async function sendWelcomeEmail({ to, name, program, username, password }: WelcomeEmailProps) {
    
    //
    // --- Integration Point for Real Email Service ---
    //
    // Example using a hypothetical email provider:
    //
    // import { EmailClient } from 'some-email-provider';
    // const client = new EmailClient(process.env.EMAIL_API_KEY);
    //
    // await client.send({
    //   to: to,
    //   from: 'admissions@campusconnect.app',
    //   subject: 'Your Application to CampusConnect has been Approved!',
    //   html: `
    //     <h1>Welcome to CampusConnect, ${name}!</h1>
    //     <p>Congratulations! We are pleased to inform you that your application for the <strong>${program}</strong> program has been approved.</p>
    //     <p>You can now log in to the student portal using the following credentials:</p>
    //     <ul>
    //       <li><strong>Username:</strong> ${username}</li>
    //       <li><strong>Temporary Password:</strong> ${password}</li>
    //     </ul>
    //     <p>Please log in and change your password immediately.</p>
    //     <p>Welcome to CampusConnect!</p>
    //   `
    // });
    //

    // For now, we will just log the details to the console as a simulation.
    // This keeps the credentials visible for you during development.
    console.log(`
        ---- EMAIL SIMULATION (would be sent to ${to}) ----
        Subject: Your Application to CampusConnect has been Approved!

        Dear ${name},

        Congratulations! We are pleased to inform you that your application for the ${program} program has been approved.

        You can now log in to the student portal using the following credentials:
        Username: ${username}
        Temporary Password: ${password}

        Please log in and change your password immediately.

        Welcome to CampusConnect!
        ----------------------------------------------------
    `);

    // We use a promise to simulate the async nature of an API call
    return Promise.resolve();
}
