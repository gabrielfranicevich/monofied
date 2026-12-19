import { describe, expect, it } from 'vitest';
import { isValidHint, parseGeneratedHints } from '../src/utils/hintGenerator.js';

describe('local hint parsing', () => {
  it('extracts short associations and removes list formatting', () => {
    expect(parseGeneratedHints('- sombrilla\n2. protector solar\nplaya', 'playa', 3))
      .toEqual(['sombrilla', 'protector solar']);
  });

  it('rejects the original word, direct word forms and invalid output', () => {
    expect(parseGeneratedHints('playa, playero, arena, ???, x', 'playa', 5))
      .toEqual(['arena']);
  });

  it('keeps accents and valid multiword hints', () => {
    expect(isValidHint('máquina del tiempo', 'reloj')).toBe(true);
  });

  it('rejects empty and oversized hints', () => {
    expect(isValidHint('', 'playa')).toBe(false);
    expect(isValidHint('una pista demasiado larga que no sirve para una ronda', 'playa')).toBe(false);
  });
});
