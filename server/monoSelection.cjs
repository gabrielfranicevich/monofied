function weightedOrder(items, weights) {
  const remaining = items.map((item, index) => ({ item, weight: Math.max(0, weights[index]) }));
  const result = [];

  while (remaining.length > 0) {
    const totalWeight = remaining.reduce((total, entry) => total + entry.weight, 0);
    if (totalWeight <= 0) {
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      result.push(...remaining.map(entry => entry.item));
      break;
    }

    let threshold = Math.random() * totalWeight;
    let selectedIndex = remaining.findIndex(entry => {
      threshold -= entry.weight;
      return threshold < 0;
    });
    if (selectedIndex === -1) selectedIndex = remaining.length - 1;
    result.push(remaining[selectedIndex].item);
    remaining.splice(selectedIndex, 1);
  }

  return result;
}

function selectMonos(playerIds, count, streaks = {}) {
  const weights = playerIds.map(id => Math.pow(0.95, streaks[id] || 0));
  return weightedOrder(playerIds, weights).slice(0, Math.min(count, playerIds.length));
}

function selectFirstSpeaker(playerIds, monoIds) {
  const monoCount = monoIds.length;
  const civilianCount = playerIds.length - monoCount;
  const civilianWeight = civilianCount > 0
    ? (playerIds.length - 0.95 * monoCount) / civilianCount
    : 1;
  const weights = playerIds.map(id => monoIds.includes(id) ? 0.95 : civilianWeight);
  return weightedOrder(playerIds, weights)[0];
}

function createPlayerOrder(playerIds, firstPlayerId, direction = 'random') {
  if (direction === 'right_to_left') {
    const startIndex = playerIds.indexOf(firstPlayerId);
    return Array.from({ length: playerIds.length }, (_, offset) =>
      playerIds[(startIndex - offset + playerIds.length) % playerIds.length]
    );
  }

  return [firstPlayerId, ...weightedOrder(
    playerIds.filter(id => id !== firstPlayerId),
    playerIds.filter(id => id !== firstPlayerId).map(() => 1)
  )];
}

module.exports = { selectMonos, selectFirstSpeaker, createPlayerOrder };
