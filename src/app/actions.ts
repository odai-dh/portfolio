"use server";

import { Resend } from 'resend';
import { headers } from 'next/headers';
import { getClientIp, incrementDailyCount } from '@/lib/rate-limit';
import { buildContactEmail, contactFormSchema } from '@/lib/contact-message';

const resend = new Resend(process.env.RESEND_API_KEY);

const RATE_LIMIT_PER_DAY = 5; // submissions per IP
const GLOBAL_LIMIT_PER_DAY = 100; // all visitors combined — circuit breaker for the Resend quota

export async function submitContactFormAction(data: unknown) {
  const parsedData = contactFormSchema.safeParse(data);

  if (!parsedData.success) {
    return { success: false, errors: parsedData.error.flatten().fieldErrors };
  }

  // Honeypot filled → almost certainly a bot; pretend success so it doesn't adapt
  if (parsedData.data.website) {
    return { success: true };
  }

  const limitError = {
    success: false as const,
    errors: { _form: ['Too many messages today. Please email me directly at odai@odaidh.dev.'] },
  };
  const ip = getClientIp(await headers());
  if ((await incrementDailyCount('contact', ip)) > RATE_LIMIT_PER_DAY) {
    return limitError;
  }
  if ((await incrementDailyCount('contact-global', 'all')) > GLOBAL_LIMIT_PER_DAY) {
    return limitError;
  }

  try {
    // Send the email using Resend
    const { data: emailData, error } = await resend.emails.send({
      from: 'Portfolio Contact <contact@odaidh.dev>',
      to: 'odai@odaidh.dev',
      replyTo: parsedData.data.email,
      ...buildContactEmail(parsedData.data),
    });

    if (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        errors: { _form: ['Failed to send message. Please try again later.'] }
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in submitContactFormAction:', error);
    return {
      success: false,
      errors: { _form: ['An unexpected error occurred. Please try again later.'] }
    };
  }
}