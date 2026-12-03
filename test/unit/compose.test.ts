import { simpleParser } from 'mailparser';
import { describe, expect, it } from 'vitest';
import { buildMime, type ComposeInput } from '../../src/mail/compose.js';

const input: ComposeInput = {
  from: 'alice@x.org',
  to: ['bob@y.org'],
  cc: ['carol@y.org'],
  bcc: ['secret@z.org'],
  subject: 'Re: Plans',
  body: 'Sounds good — see you then.',
  messageId: '<fixed@x.org>',
  date: new Date('2025-05-01T10:00:00Z'),
  inReplyTo: '<orig@y.org>',
  references: '<root@y.org> <orig@y.org>',
};

describe('buildMime', () => {
  it('builds a message with threading headers and fixed Message-ID', async () => {
    const parsed = await simpleParser(await buildMime(input, { keepBcc: false }));
    expect(parsed.messageId).toBe('<fixed@x.org>');
    expect(parsed.inReplyTo).toBe('<orig@y.org>');
    expect(parsed.references).toEqual(['<root@y.org>', '<orig@y.org>']);
    expect(parsed.subject).toBe('Re: Plans');
    expect(parsed.text?.trim()).toBe('Sounds good — see you then.');
    expect(parsed.bcc).toBeUndefined();
  });

  it('keeps Bcc only when asked (for Drafts/Sent copies)', async () => {
    const parsed = await simpleParser(await buildMime(input, { keepBcc: true }));
    const bcc = Array.isArray(parsed.bcc) ? parsed.bcc[0] : parsed.bcc;
    expect(bcc?.text).toContain('secret@z.org');
  });

  it('builds multipart/alternative with text and HTML parts when html is given', async () => {
    const raw = await buildMime({ ...input, body: 'Hello', html: '<p><b>Hello</b></p>' }, { keepBcc: false });
    expect(raw.toString()).toMatch(/Content-Type: multipart\/alternative/i);
    const parsed = await simpleParser(raw);
    expect(parsed.text?.trim()).toBe('Hello');
    expect(parsed.html).toContain('<p><b>Hello</b></p>');
  });

  it('builds a single text/plain part without html', async () => {
    const raw = await buildMime(input, { keepBcc: false });
    expect(raw.toString()).not.toMatch(/multipart\/alternative|text\/html/i);
  });

  it('rejects CR or LF in header fields', async () => {
    await expect(buildMime({ ...input, subject: 'Hi\r\nBcc: evil@z.org' }, { keepBcc: false })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(buildMime({ ...input, to: ['bob@y.org\nBcc: evil@z.org'] }, { keepBcc: false })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(buildMime({ ...input, inReplyTo: '<a@b>\r\nX: y' }, { keepBcc: false })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });
});
