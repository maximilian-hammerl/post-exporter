import { describe, expect, it } from 'vitest';
import { LABELS } from './label';
import { copySafely } from './safe-html';

function copy(html: string, includeImages = true): string {
  const source = new DOMParser().parseFromString(html, 'text/html');
  const page = document.implementation.createHTMLDocument();
  page.body.append(
    copySafely(source.body, page, {
      baseUrl: new URL('https://forum.example/forum/titel-1-t.html'),
      includeImages,
      savedImages: new Map<string, string>([
        ['https://static2.yooco.de/Topf.jpg', './Suppe/001-001.jpg'],
        ['https://forum.example/images/smilies/cry.gif', './Suppe/001-002.gif'],
      ]),
      labels: LABELS.de,
    }),
  );

  return page.body.innerHTML;
}

describe('copySafely', () => {
  it.each([
    ['http://static2.yooco.de/Topf.jpg', './Suppe/001-001.jpg'],
    ['/images/smilies/cry.gif', './Suppe/001-002.gif'],
    ['/images/other.gif', 'https://forum.example/images/other.gif'],
    ['https://a.example/Topf.jpg', 'https://a.example/Topf.jpg'],
  ])('loads the image %s from %s', (address, source) => {
    expect(copy(`<img src="${address}">`)).toBe(`<img src="${source}">`);
  });

  it('keeps links to the original of a saved image', () => {
    const address = 'https://static2.yooco.de/Topf.jpg';

    expect(copy(`<a href="${address}"><img src="${address}"></a>`)).toBe(
      `<a href="${address}"><img src="./Suppe/001-001.jpg"></a>`,
    );
  });

  it.each([
    '<p>Er sagte <em>nie</em>, <b>wirklich <i>nie</i></b>.</p>',
    '<p>&lt;b&gt; &amp; „Grüße“ 😀&nbsp;</p>',
    'Eins<br>Zwei<hr>Drei',
    '<ol start="3"><li>Eins</li></ol>',
    '<center><font color="red" face="Arial">Eins</font></center>',
    '<p style="color: red; text-align: center;">Eins</p>',
    '<div class="quote">Eins</div>',
    '<div class="code">Eins</div>',
    '<p style="line-height: 1.5;">Eins</p>',
    '<img src="https://a.example/a.png" style="height: 20px;">',
    '<table border="1"><tbody><tr><td colspan="2">Eins</td></tr></tbody></table>',
    '<a href="https://a.example/x">Eins</a>',
    '<img alt="Haus" width="80" src="http://static2.yooco.de/Haus.jpg">',
    '<img src="data:image/png;base64,AAAA">',
  ])('keeps %s', (html) => {
    expect(copy(html)).toBe(html);
  });

  it.each([
    ['<script>alert()</script>Eins', 'Eins'],
    ['<style>p {}</style><!-- Zwei -->Eins', 'Eins'],
    ['<p onclick="alert()">Eins</p>', '<p>Eins</p>'],
    ['<img src="x:" onerror="alert()">', '<img>'],
    ['<a href="javascript:alert()">Eins</a>', '<a>Eins</a>'],
    ['<a href=" java\nscript:alert()">Eins</a>', '<a>Eins</a>'],
    ['<a href="data:text/html,Zwei">Eins</a>', '<a>Eins</a>'],
    ['<img src="file://server/a.png">', '<img>'],
    ['<img srcset="https://a.example/a.png">', '<img>'],
    ['<svg onload="alert()"><script>alert()</script><text>Eins</text></svg>', 'Eins'],
    ['<svg><a xlink:href="javascript:alert()">Eins</a></svg>', '<a>Eins</a>'],
    ['<math><mtext><style><img src="x:" onerror="alert()"></style></mtext></math>Eins', 'Eins'],
    [
      '<noscript><p title="</noscript><img src=x: onerror=alert()>">Eins</p></noscript>',
      '<p title="</noscript><img src=x: onerror=alert()>">Eins</p>',
    ],
    ['<form action="https://a.example"><button>Eins</button></form>', 'Eins'],
    ['<textarea><img onerror="alert()"></textarea>', '&lt;img onerror="alert()"&gt;'],
    ['<p id="a" class="post">Eins</p>', '<p>Eins</p>'],
    [
      '<p style="position: fixed; display: none; color: red">Eins</p>',
      '<p style="color: red;">Eins</p>',
    ],
    ['<p style="margin-top: -500px; color: red">Eins</p>', '<p style="color: red;">Eins</p>'],
  ])('makes %s safe', (html, safeHtml) => {
    const result = copy(html);

    // Some browsers and jsdom write "<" in attributes as "&lt;"
    expect(
      result.replaceAll(/="[^"]*"/g, (text) =>
        text.replaceAll('&lt;', '<').replaceAll('&gt;', '>'),
      ),
    ).toBe(safeHtml);
    expect(copy(result)).toBe(result);
  });

  it.each([
    ['height: 0px', ' style="min-height: 0px;"'],
    ['line-height: 0', ''],
    ['line-height: 5px', ''],
    ['line-height: 50%', ''],
    ['text-shadow: 0px 300px red', ''],
    ['text-decoration-thickness: 300px', ''],
    ['text-indent: -300px', ''],
  ])('does not let a post cover others with "%s"', (style, safeStyle) => {
    expect(copy(`<p style="${style}">Eins</p>`)).toBe(`<p${safeStyle}>Eins</p>`);
  });

  it('loads nothing through styles', () => {
    expect(copy('<p style="background: red url(https://a.example/a.png)">Eins</p>')).toBe(
      '<p style="background-color: red;">Eins</p>',
    );
    expect(copy('<ul style="list-style: url(https://a.example/a.png)"></ul>')).not.toContain('url');
  });

  it('makes addresses complete', () => {
    expect(copy('<a href="/b"><img src="/a.png"></a>')).toBe(
      '<a href="https://forum.example/b"><img src="https://forum.example/a.png"></a>',
    );
    expect(copy('<a href="#oben">Eins</a>')).toBe('<a>Eins</a>');
  });

  it('replaces embedded videos and audio by links', () => {
    expect(copy('<iframe src="https://www.youtube.com/embed/x-1?rel=0"></iframe>')).toBe(
      '[Video unter <a href="https://www.youtube.com/watch?v=x-1">https://www.youtube.com/watch?v=x-1</a>]',
    );
    expect(copy('<iframe src="javascript:alert()"></iframe>')).toBe('[Video]');
    expect(copy('<audio src="/a.mp3"></audio>')).toBe(
      '[Audio unter <a href="https://forum.example/a.mp3">https://forum.example/a.mp3</a>]',
    );
  });

  it('leaves out images on request, but not smileys and links', () => {
    expect(copy('Eins<img src="/a.png">', false)).toBe('Eins');
    expect(copy('Hallo <img src="/images/smilies/cry.gif">', false)).toBe('Hallo [Smiley: cry]');
    expect(copy('<a href="https://a.example/"><img src="/a.png"></a>', false)).toBe(
      '<a href="https://a.example/">https://a.example/</a>',
    );
  });
});
