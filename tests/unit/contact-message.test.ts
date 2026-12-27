import { describe, expect, it } from 'vitest';
import { buildContactEmail, contactFormSchema } from '@/lib/contact-message';

const valid = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello there, nice site!' };

describe('contactFormSchema', () => {
  it('accepts a normal message', () => {
    expect(contactFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['name', 'x'.repeat(101)],
    ['email', `${'x'.repeat(250)}@example.com`],
    ['message', 'x'.repeat(5001)],
  ])('refuses an oversized %s', (field, value) => {
    expect(contactFormSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });
});

describe('buildContactEmail', () => {
  it('shows HTML from a visitor as text instead of rendering it', () => {
    const { html } = buildContactEmail({
      ...valid,
      name: '<img src="https://evil.example/pixel">',
      message: '<a href="https://evil.example">Reset your password</a>',
    });
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<a ');
    expect(html).toContain('&lt;a href=&quot;https://evil.example&quot;&gt;Reset your password&lt;/a&gt;');
  });

  it('keeps line breaks in the message and the plain-text version as written', () => {
    const { html, text } = buildContactEmail({ ...valid, message: 'Tom & Jerry\nsecond line' });
    expect(html).toContain('Tom &amp; Jerry<br>second line');
    expect(text).toContain('Tom & Jerry\nsecond line');
  });

  it('keeps the subject on one line', () => {
    expect(buildContactEmail({ ...valid, name: 'Ada\r\nBcc: someone' }).subject).not.toMatch(/[\r\n]/);
  });
});
