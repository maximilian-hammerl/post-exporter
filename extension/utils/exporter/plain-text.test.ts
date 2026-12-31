import { describe, expect, it } from 'vitest';
import { LABELS } from './label';
import { convertToLines } from './plain-text';

function convert(html: string, includeImages = true): string[] {
  const page = new DOMParser().parseFromString(html, 'text/html');

  return convertToLines(page.body, {
    baseUrl: new URL('https://forum.example/forum/titel-1-t.html'),
    includeImages,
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
    ['headings', '<h2>Eins</h2>Zwei', ['Eins', 'Zwei']],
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
    [
      'lists',
      'Vorher<ul><li>Eins</li><li><p>Zwei</p></li></ul>Nachher',
      ['Vorher', '- Eins', '- Zwei', 'Nachher'],
    ],
    [
      'numbered lists',
      '<ol start="3">\n<li>Eins</li>\n<li>Zwei<br>Drei</li>\n</ol>',
      ['3. Eins', '4. Zwei', 'Drei'],
    ],
    [
      'nested lists',
      '<ol><li>Eins<ul><li>Zwei</li></ul></li><li>Drei</li></ol>',
      ['1. Eins', '- Zwei', '2. Drei'],
    ],
    ['images in lists', '<ul><li><img alt="A"></li><li>Eins</li></ul>', ['- [A]', '- Eins']],
    ['nothing for empty list items', '<ul><li></li></ul>Eins', ['Eins']],
    [
      'quotes',
      'Vorher<div class="quote">Eins<br><br>Zwei<br></div>Nachher',
      ['Vorher', '> Eins', '>', '> Zwei', 'Nachher'],
    ],
    [
      'quotes in quotes',
      '<div class="quote"><div class="quote">Eins</div>Zwei</div>',
      ['> > Eins', '> Zwei'],
    ],
    ['nothing for empty quotes', '<div class="quote"><br></div>Eins', ['Eins']],
    ['dividing lines', '<p>Eins</p><hr><p>Zwei</p>', ['Eins', '---', 'Zwei']],
    ['spaces like a browser', '<p>\n  Eins \n <b> und</b> \t zwei&nbsp;\n</p>', ['Eins und zwei']],
    ['special characters', '<p>&lt;b&gt; &amp; „Grüße“ 😀</p>', ['<b> & „Grüße“ 😀']],
    ['preformatted text', '<pre>Eins\n  Zwei\n\nDrei</pre>', ['Eins', '  Zwei', '', 'Drei']],
    [
      'no invisible text',
      '<p>Eins</p><style>p {}</style><script>alert()</script><!-- Zwei -->',
      ['Eins'],
    ],
    ['preformatted text in other elements', '<pre>Eins<b>\n  Zwei</b></pre>', ['Eins', '  Zwei']],
    ['nothing for empty content', '<p>&nbsp;</p><p><br></p>', []],
  ])('creates %s', (_, html, lines) => {
    expect(convert(html)).toStrictEqual(lines);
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
    expect(convert(`<p><b>Vorher</b> ${html} nachher</p>`)).toStrictEqual([
      'Vorher',
      description,
      'nachher',
    ]);
  });

  it.each([
    ['<a href="https://a.example/x">hier</a>', 'hier (https://a.example/x)'],
    ['<a href="https://a.example/x">hier </a>', 'hier (https://a.example/x)'],
    ['<a href="/forum/b-2-t.html">hier</a>', 'hier (https://forum.example/forum/b-2-t.html)'],
    ['<a href="/">hier</a>', 'hier (https://forum.example/)'],
    ['<a href="mailto:a@b.example">Mail</a>', 'Mail (mailto:a@b.example)'],
    ['<a href="https://www.a.example/">a.example</a>', 'a.example'],
    ['<a href="https://a.example/ü">https://a.example/ü</a>', 'https://a.example/ü'],
    ['<a href="mailto:a@b.example">a@b.example</a>', 'a@b.example'],
    ['<a href="#oben">hier</a>', 'hier'],
    ['<a href="javascript:alert()">hier</a>', 'hier'],
    ['<a name="oben">hier</a>', 'hier'],
    ['<a href="https://a.example/x"></a>hier', 'hier'],
  ])('shows hidden addresses of links in %s', (html, text) => {
    expect(convert(`<p>Lest ${html} weiter</p>`)).toStrictEqual([`Lest ${text} weiter`]);
  });

  it('shows where linked images lead to', () => {
    expect(convert('<a href="https://a.example/x"><img src="/a.png" alt="A"></a>')).toStrictEqual([
      '[A unter https://forum.example/a.png]',
      '(https://a.example/x)',
    ]);
    expect(convert('<a href="/a.png"><img src="/a.png" alt="A"></a>')).toStrictEqual([
      '[A unter https://forum.example/a.png]',
    ]);
  });

  it.each([
    [
      '<iframe src="//www.youtube.com/embed/x"><p>Alt</p></iframe>',
      'https://www.youtube.com/watch?v=x',
    ],
    ['<video src="/a.mp4">Alt</video>', 'https://forum.example/a.mp4'],
    ['<video><source src="/a.mp4"></video>', 'https://forum.example/a.mp4'],
  ])('shows the address of the video in %s', (html, url) => {
    expect(convert(`Vorher ${html} nachher`)).toStrictEqual([
      'Vorher',
      `[Video unter ${url}]`,
      'nachher',
    ]);
  });

  it.each([
    ['<audio src="/a.mp3"></audio>', '[Audio unter https://forum.example/a.mp3]'],
    ['<object data="/a.pdf">Alt</object>', '[Datei unter https://forum.example/a.pdf]'],
    ['<object><embed src="/a.swf"></object>', '[Datei unter https://forum.example/a.swf]'],
    [
      '<object><param name="movie" value="/a.swf"></object>',
      '[Datei unter https://forum.example/a.swf]',
    ],
    [
      '<object><param name="movie" value="/a.swf"><embed src="/a.swf"></object>',
      '[Datei unter https://forum.example/a.swf]',
    ],
  ])('mentions the file in %s', (html, text) => {
    expect(convert(html)).toStrictEqual([text]);
  });

  it.each([
    ['/templates/core/images/smilies/biggrin.gif', '', '[Smiley: biggrin]'],
    ['http://static2.yooco.de/n/1/images/smilies/orig/0baa16d5c4.gif', '', '[Smiley]'],
    ['/templates/core/images/smilies/biggrin.gif', ':D', '[Smiley: :D]'],
  ])('keeps the smiley %s with name "%s" within the sentence', (source, name, text) => {
    const html = `Hallo <img src="${source}" alt="${name}"> du`;

    expect(convert(html)).toStrictEqual([`Hallo ${text} du`]);
    expect(convert(html, false)).toStrictEqual([`Hallo ${text} du`]);
  });

  it.each([
    ['<img alt="A"><br>Text', ['[A]', 'Text']],
    ['<img alt="A"><br><br>Text', ['[A]', '', 'Text']],
    ['Text<br><img alt="A"> <img alt="B">', ['Text', '[A]', '[B]']],
    ['<p><img alt="A"></p><p>Text</p>', ['[A]', 'Text']],
    ['<pre><img alt="A">Text</pre>', ['[A]', 'Text']],
  ])('adds no empty lines around images in %s', (html, lines) => {
    expect(convert(html)).toStrictEqual(lines);
  });

  it('leaves out images on request', () => {
    expect(convert('<p>Vorher <img src="/a.png"> nachher</p>', false)).toStrictEqual([
      'Vorher nachher',
    ]);
  });
});
