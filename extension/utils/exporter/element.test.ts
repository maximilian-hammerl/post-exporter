import { describe, expect, it } from 'vitest';
import { findMediaAddress } from './element';

describe('findMediaAddress', () => {
  it.each([
    ['https://www.youtube.com/embed/x-1', 'https://www.youtube.com/watch?v=x-1'],
    ['//youtube.com/embed/x?rel=0', 'https://www.youtube.com/watch?v=x'],
    ['https://www.youtube-nocookie.com/embed/x', 'https://www.youtube.com/watch?v=x'],
    ['https://www.youtube.com/embed/x?start=90', 'https://www.youtube.com/watch?v=x&t=90'],
  ])('finds for %s the page %s', (source, address) => {
    const video = document.createElement<'div'>('div');
    video.setAttribute('src', source);

    expect(findMediaAddress(video, new URL('https://forum.example'))).toBe(address);
  });

  it.each([
    'https://www.youtube.com/embed/videoseries?list=x',
    'https://www.youtube.com/embed/live_stream?channel=x',
    'https://www.youtube.com/embed/x?list=y',
    'https://player.vimeo.com/video/1',
    'https://youtube.com.example/embed/x',
  ])('keeps %s', (source) => {
    const video = document.createElement<'div'>('div');
    video.setAttribute('src', source);

    expect(findMediaAddress(video, new URL('https://forum.example'))).toBe(source);
  });
});
