import { describe, expect, it } from 'vitest';
import { LABELS } from './label';
import { convertToLines } from './plain-text';

function convert(html: string, images = true): string[] {
  const page = new DOMParser().parseFromString(html, 'text/html');

  return convertToLines(page.body, {
    baseUrl: new URL('https://forum.example/forum/titel-1-t.html'),
    images,
    labels: LABELS.de,
  });
}

describe('convertToLines', () => {
  it.each([
    ['one line per paragraph', '<p>Eins</p>\n<p>Zwei</p>', ['Eins', 'Zwei']],
    [
      'formatted text on the same line',
      '<p>Er sagte <em>nie</em>, <b>wirklich <i>nie</i></b>.</p>',
      ['Er sagte nie, wirklich nie.'],
    ],
    ['line breaks', 'Eins<br>Zwei', ['Eins', 'Zwei']],
    ['empty lines', 'Eins<br><br>Zwei', ['Eins', '', 'Zwei']],
    [
      'empty lines from paragraphs',
      '<p>1</p><p>&nbsp;</p><p>2</p><p><br></p><p>3</p>',
      ['1', '', '2', '', '3'],
    ],
    ['at most one empty line', '<br>Eins<br> <br>&nbsp;<br><br>Zwei<br><br>', ['Eins', '', 'Zwei']],
    [
      'no empty line after a line break at the end of a block',
      '<p>Eins<br></p><p>Zwei</p>',
      ['Eins', 'Zwei'],
    ],
    ['text next to a block', 'Eins<div>Zwei</div>Drei', ['Eins', 'Zwei', 'Drei']],
    ['nested blocks', '<div><blockquote><p>Eins</p></blockquote>Zwei</div>', ['Eins', 'Zwei']],
    ['lists', '<ul><li>Eins</li><li>Zwei</li></ul>', ['Eins', 'Zwei']],
    ['spaces like a browser', '<p>\n  Eins \n <b> und</b> \t zwei&nbsp;\n</p>', ['Eins und zwei']],
    ['special characters', '<p>&lt;b&gt; &amp; „Grüße“ 😀</p>', ['<b> & „Grüße“ 😀']],
    ['preformatted text', '<pre>Eins\n  Zwei\n\nDrei</pre>', ['Eins', '  Zwei', '', 'Drei']],
    ['no invisible text', '<style>p {}</style><!-- Eins --><p>Zwei</p>', ['Zwei']],
    ['nothing for empty content', '<p>&nbsp;</p><p><br></p>', []],
  ])('creates %s', (_, html, lines) => {
    expect(convert(html)).toEqual(lines);
  });

  it.each([
    [
      '<img src="http://static2.yooco.de/Haus.jpg" alt="Haus.jpg">',
      '[Haus.jpg unter http://static2.yooco.de/Haus.jpg]',
    ],
    ['<img src="/images/a.png" alt="">', '[Bild unter https://forum.example/images/a.png]'],
    ['<img src="http://[">', '[Bild unter http://[]'],
    ['<img src="data:image/png;base64,AAAA">', '[Bild]'],
    ['<img alt="Haus">', '[Haus]'],
  ])('describes %s', (html, description) => {
    expect(convert(`<p><b>Vorher</b> ${html} nachher</p>`)).toEqual([
      'Vorher',
      description,
      'nachher',
    ]);
  });

  it.each([
    ['<img alt="A"><br>Text', ['[A]', 'Text']],
    ['<img alt="A"><br><br>Text', ['[A]', '', 'Text']],
    ['Text<br><img alt="A"> <img alt="B">', ['Text', '[A]', '[B]']],
    ['<p><img alt="A"></p><p>Text</p>', ['[A]', 'Text']],
    ['<pre><img alt="A">Text</pre>', ['[A]', 'Text']],
  ])('adds no empty lines around images in %s', (html, lines) => {
    expect(convert(html)).toEqual(lines);
  });

  it('leaves out images on request', () => {
    expect(convert('<p>Vorher <img src="/a.png"> nachher</p>', false)).toEqual(['Vorher nachher']);
  });
});
