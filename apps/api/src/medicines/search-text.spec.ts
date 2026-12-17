import { toSearchText } from './search-text.js';

describe('toSearchText', () => {
  it('removes accents and capitals', () => {
    expect(toSearchText('Dolodemo', 'Paracétamol')).toBe(
      'dolodemo paracetamol',
    );
  });

  it('gives the same text for both ways to write an accent', () => {
    expect(toSearchText('e\u0301')).toBe(toSearchText('\u00e9'));
  });
});
