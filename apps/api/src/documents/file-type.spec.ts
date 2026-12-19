import { documentType } from './file-type.js';

describe('document type', () => {
  it('comes from the first bytes, not the name', () => {
    expect(documentType(Buffer.from('%PDF-1.7\n'))).toBe('application/pdf');
    expect(documentType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(documentType(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe('image/png');
    expect(documentType(Buffer.from('RIFF\0\0\0\0WEBP'))).toBe('image/webp');
    expect(documentType(Buffer.from('<html>%PDF-'))).toBeUndefined();
    expect(documentType(Buffer.from(''))).toBeUndefined();
  });
});
