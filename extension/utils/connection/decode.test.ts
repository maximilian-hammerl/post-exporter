import { describe, expect, it } from 'vitest';
import { decodeHtml } from './decode';

const LATIN1 = Uint8Array.from([0x47, 0x72, 0xfc, 0xdf, 0x65]);

function encode(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from<string>(text, (character) => character.charCodeAt(0));
}

describe('decodeHtml', () => {
  it('uses the encoding that the server sent', () => {
    expect(decodeHtml(LATIN1, 'text/html; charset=ISO-8859-1')).toBe('Grüße');
    expect(decodeHtml(LATIN1, 'text/html;charset="iso-8859-1"')).toBe('Grüße');
  });

  it.each([
    '<meta charset="iso-8859-1">',
    '<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">',
  ])('uses the encoding in "%s"', (meta) => {
    expect(decodeHtml(encode(`${meta}Grüße`), 'text/html')).toBe(`${meta}Grüße`);
  });

  it('ignores encodings that do not exist', () => {
    const html = '<meta charset="iso-8859-1">Grüße';

    expect(decodeHtml(encode(html), 'text/html; charset=none')).toBe(html);
    expect(decodeHtml(new TextEncoder().encode('Grüße'), 'text/html; charset=none')).toBe('Grüße');
  });

  it('otherwise uses UTF-8', () => {
    expect(decodeHtml(new TextEncoder().encode('Grüße 😀'), '')).toBe('Grüße 😀');
  });
});
