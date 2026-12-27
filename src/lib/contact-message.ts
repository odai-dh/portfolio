import { z } from 'zod';

// The contact form's rules and the email it sends. The form and the server action share this
// schema so they can't disagree; the server's check is the one that counts. The length limits
// stop one submission from filling the inbox (a server action accepts up to 1 MB).
export const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(100, 'Name must be at most 100 characters.'),
  email: z.string().max(254, 'Please enter a valid email address.').email('Please enter a valid email address.'),
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters.')
    .max(5000, 'Message must be at most 5,000 characters.'),
  website: z.string().optional(), // honeypot: humans never see or fill this field
});

export type ContactMessage = z.infer<typeof contactFormSchema>;

const HTML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}

/** Visitors write these fields, so they are escaped: otherwise a message could put its own links and images in the email. */
export function buildContactEmail({ name, email, message }: ContactMessage) {
  return {
    subject: `New Contact Form Submission from ${name.replace(/\s+/g, ' ').trim()}`, // a subject is one line
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
      `,
  };
}
