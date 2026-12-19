import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlayerOrder, selectFirstSpeaker, selectMonos } from '../server/monoSelection.cjs';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('mono selection', () => {
  it('reduces the selection weight of players who were monos in consecutive rounds', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.6);

    const withoutStreak = selectMonos(['p1', 'p2'], 1, {});
    const withStreak = selectMonos(['p1', 'p2'], 1, { p2: 10 });

    expect(withoutStreak).toEqual(['p2']);
    expect(withStreak).toEqual(['p1']);
  });

  it('gives each mono a 0.95/n chance of speaking first', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.31);
    expect(selectFirstSpeaker(['mono', 'civilian-1', 'civilian-2'], ['mono'])).toBe('mono');

    vi.spyOn(Math, 'random').mockReturnValue(0.32);
    expect(selectFirstSpeaker(['mono', 'civilian-1', 'civilian-2'], ['mono'])).toBe('civilian-1');
  });

  it('orders each next player to the right from a random starting player', () => {
    expect(createPlayerOrder(['p1', 'p2', 'p3', 'p4'], 'p3', 'right_to_left'))
      .toEqual(['p3', 'p2', 'p1', 'p4']);
  });

  it('keeps the randomly selected first player at the start of a random order', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(createPlayerOrder(['p1', 'p2', 'p3'], 'p2', 'random')[0]).toBe('p2');
  });
});
