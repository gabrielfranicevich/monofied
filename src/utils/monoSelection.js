export const shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const selectWeighted = (items, weights) => {
  const remaining = items.map((item, index) => ({ item, weight: Math.max(0, weights[index]) }));
  const selected = [];

  while (remaining.length > 0) {
    const totalWeight = remaining.reduce((total, entry) => total + entry.weight, 0);
    if (totalWeight <= 0) {
      selected.push(...shuffle(remaining.map(entry => entry.item)));
      break;
    }

    let threshold = Math.random() * totalWeight;
    const selectedIndex = remaining.findIndex(entry => {
      threshold -= entry.weight;
      return threshold < 0;
    });
    const index = selectedIndex === -1 ? remaining.length - 1 : selectedIndex;
    selected.push(remaining[index].item);
    remaining.splice(index, 1);
  }

  return selected;
};

export const selectMonos = (playerIds, numMonos, streaks = {}) => {
  const weights = playerIds.map(id => Math.pow(0.95, streaks[id] || 0));
  return selectWeighted(playerIds, weights).slice(0, numMonos);
};

export const selectFirstSpeaker = (playerIds, monoIds) => {
  const monoCount = monoIds.length;
  const civilianCount = playerIds.length - monoCount;
  const civilianWeight = civilianCount > 0
    ? (playerIds.length - 0.95 * monoCount) / civilianCount
    : 1;
  const weights = playerIds.map(id => monoIds.includes(id) ? 0.95 : civilianWeight);
  return selectWeighted(playerIds, weights)[0];
};

export const createTurnOrder = (playerIds, firstPlayerId, direction = 'random') => {
  if (direction === 'right_to_left') {
    const startIndex = playerIds.indexOf(firstPlayerId);
    return Array.from({ length: playerIds.length }, (_, offset) =>
      playerIds[(startIndex - offset + playerIds.length) % playerIds.length]
    );
  }

  return [firstPlayerId, ...shuffle(playerIds.filter(id => id !== firstPlayerId))];
};
