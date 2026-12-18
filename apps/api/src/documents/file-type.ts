import { photoType, type PhotoType } from '../prescriptions/photo-type.js';

export type DocumentType = PhotoType | 'application/pdf';

/** From the first bytes of the file: the type the browser sends can be wrong. */
export function documentType(file: Buffer): DocumentType | undefined {
  if (file.subarray(0, 5).toString('latin1') === '%PDF-') {
    return 'application/pdf';
  }
  return photoType(file);
}
