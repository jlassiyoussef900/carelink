export type PhotoType = 'image/jpeg' | 'image/png' | 'image/webp';

/** From the first bytes of the file. The type the browser sends can be wrong. */
export function photoType(file: Buffer): PhotoType | undefined {
  if (file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return 'image/jpeg';
  }
  if (file.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) {
    return 'image/png';
  }
  const text = file.subarray(0, 12).toString('latin1');
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return 'image/webp';
  return undefined;
}
