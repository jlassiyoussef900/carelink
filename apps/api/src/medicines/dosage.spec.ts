import { normalizeDosage } from './dosage.js';

const same = (a: string, b: string) =>
  normalizeDosage(a) === normalizeDosage(b);

describe('normalizeDosage', () => {
  it.each([
    ['1 g', '1g'],
    ['1 g', '1000 MG'],
    ['0,5 g', '500 mg'],
    ['100 \u00b5g', '100 \u03bcg'],
    ['100 \u00b5g', '0.1 mg'],
    ['5 mg/ml', '5mg/ml'],
  ])('%s is %s', (a, b) => expect(same(a, b)).toBe(true));

  it.each([
    ['1 g', '1 mg'],
    ['500 mg', '50 mg'],
    ['5 mg/ml', '5 mg'],
    ['500', '500 mg'],
    ['', '1 g'],
  ])('%s is not %s', (a, b) => expect(same(a, b)).toBe(false));
});
