import { cleanJpeg } from './clean-jpeg.js';

const part = (marker: number, content: string) => {
  const data = Buffer.from(content, 'latin1');
  return Buffer.concat([Buffer.from([0xff, marker, 0, data.length + 2]), data]);
};
const start = Buffer.from([0xff, 0xd8]);
const end = Buffer.from([0xff, 0xd9]);
const jfif = part(0xe0, 'JFIF');
const colours = part(0xee, 'Adobe');
const table = part(0xdb, 'table');
// 0xff 0x00 and 0xff 0xd3 are picture data, not the end of it.
const scan = Buffer.concat([
  part(0xda, 'scan'),
  Buffer.from([1, 0xff, 0, 2, 0xff, 0xd3, 3]),
]);
const clean = Buffer.concat([start, jfif, colours, table, scan, scan, end]);

describe('cleanJpeg', () => {
  it('leaves out the metadata and what follows the picture', () => {
    const dirty = Buffer.concat([
      start,
      jfif,
      part(0xe1, 'Exif GPS'),
      part(0xe2, 'preview'),
      colours,
      part(0xfe, 'comment'),
      table,
      scan,
      part(0xe1, 'late GPS'),
      Buffer.from([0xff]), // padding
      scan,
      end,
      Buffer.from('a video with GPS'),
    ]);
    expect(cleanJpeg(dirty)).toEqual(clean);
  });

  it('changes nothing in a JPEG without metadata', () => {
    expect(cleanJpeg(clean)).toEqual(clean);
  });

  it.each([
    ['an empty file', Buffer.alloc(0)],
    ['a PNG', Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])],
    ['a text', Buffer.from('<svg onload=alert(1)>')],
    ['a JPEG cut in its picture', clean.subarray(0, -2)],
    ['a JPEG cut in a part', clean.subarray(0, 8)],
    [
      'a part of length 0',
      Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0, 0xff, 0xd9]),
    ],
    ['bytes between two parts', Buffer.concat([start, Buffer.from([7]), end])],
  ])('refuses %s', (_, file) => {
    expect(cleanJpeg(file)).toBeUndefined();
  });
});
