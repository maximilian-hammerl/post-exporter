// @vitest-environment node
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { createZip, type ExportFile } from './zip';

type UnzippedFile = {
  path: string;
  content: string;
  isCompressed: boolean;
};

const COMPRESSED = 8;

/** Reads the list at the end of a ZIP file, and the files it refers to */
async function unzip(zip: Blob): Promise<UnzippedFile[]> {
  const bytes = Buffer.from(await zip.arrayBuffer());
  const files: UnzippedFile[] = [];

  for (let entry = bytes.indexOf('PK\u0001\u0002'); entry !== -1;) {
    const method = bytes.readUInt16LE(entry + 10);
    const size = bytes.readUInt32LE(entry + 20);
    const pathEnd = entry + 46 + bytes.readUInt16LE(entry + 28);
    const file = bytes.readUInt32LE(entry + 42);
    const start = file + 30 + bytes.readUInt16LE(file + 26) + bytes.readUInt16LE(file + 28);
    const content = bytes.subarray(start, start + size);

    files.push({
      path: bytes.toString('utf-8', entry + 46, pathEnd),
      content: (method === COMPRESSED ? inflateRawSync(content) : content).toString(),
      isCompressed: method === COMPRESSED,
    });
    entry = bytes.indexOf('PK\u0001\u0002', pathEnd);
  }

  return files;
}

describe('createZip', () => {
  it('contains all files, and only compresses text', async () => {
    const text = 'Grüße 😀 '.repeat(1000);

    async function* createFiles(): AsyncGenerator<ExportFile> {
      yield { path: 'Für 😀 Gruppe/Suppe #1 Thema.html', content: text };
      yield {
        path: 'Für 😀 Gruppe/001-001.png',
        content: new Blob(['PNG'], { type: 'image/png' }),
      };
      yield { path: 'leer.txt', content: '' };
    }

    const zip = await createZip(createFiles());

    expect(zip.type).toBe('application/zip');
    expect(await unzip(zip)).toStrictEqual([
      { path: 'Für 😀 Gruppe/Suppe #1 Thema.html', content: text, isCompressed: true },
      { path: 'Für 😀 Gruppe/001-001.png', content: 'PNG', isCompressed: false },
      { path: 'leer.txt', content: '', isCompressed: expect.any(Boolean) },
    ]);
  });

  it('fails if a file cannot be created, instead of being incomplete', async () => {
    async function* createFiles(): AsyncGenerator<ExportFile> {
      yield { path: 'a.txt', content: 'Eins' };
      throw new Error('Stopped');
    }

    await expect(createZip(createFiles())).rejects.toThrow('Stopped');
  });
});
