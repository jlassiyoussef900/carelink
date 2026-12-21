const START = 0xffd8;
const END = 0xd9;
const SCAN = 0xda;

/** Comments, and what cameras add: the place, the date, the phone, a preview. */
const isMetadata = (marker: number) =>
  marker === 0xfe ||
  // 0xee says how the colours are stored, so the picture needs it.
  (marker >= 0xe1 && marker <= 0xef && marker !== 0xee);

/** Inside the picture data, 0xff is followed by 0 or a restart marker. */
const isPictureData = (byte: number) =>
  byte === 0 || (byte >= 0xd0 && byte <= 0xd7);

/**
 * A copy of the JPEG without its metadata, nor anything added after its end.
 * Undefined when the file isn't a complete JPEG.
 */
export function cleanJpeg(file: Buffer): Buffer | undefined {
  if (file.length < 4 || file.readUInt16BE(0) !== START) return undefined;
  const kept = [file.subarray(0, 2)];
  let at = 2;
  while (at + 1 < file.length) {
    const marker = file[at + 1];
    if (file[at] !== 0xff) return undefined;
    if (marker === 0xff) {
      // Padding before a marker.
      at++;
      continue;
    }
    if (marker === END) {
      return Buffer.concat([...kept, file.subarray(at, at + 2)]);
    }
    if (at + 4 > file.length) return undefined;
    const length = file.readUInt16BE(at + 2);
    let end = at + 2 + length;
    if (length < 2 || end > file.length) return undefined;
    if (marker === SCAN) {
      while (
        end < file.length &&
        (file[end] !== 0xff || isPictureData(file[end + 1]))
      ) {
        end++;
      }
    }
    if (!isMetadata(marker)) kept.push(file.subarray(at, end));
    at = end;
  }
  return undefined;
}
