import { useState, useCallback, useEffect } from 'react';
import { useLocalStorage } from '../useLocalStorage';
import { THEMES } from '../../data/constants';
import { generateHints } from '../../utils/hintGenerator';
import { createTurnOrder, selectFirstSpeaker, selectMonos } from '../../utils/monoSelection';

export const useOfflineGameplay = (setScreen, setupData, customLists) => {
  const {
    selectedThemes,
    numPlayers,
    numMonos,
    playerNames,
    playerIds = [],
    showMonoHints,
    turnDirection = 'random'
  } = setupData;

  const [currentPlayerIndex, setCurrentPlayerIndex] = useLocalStorage('mono_game_playerIndex', 0);
  const [gameData, setGameData] = useLocalStorage('mono_game_data', null);
  const [monoStreaks, setMonoStreaks] = useLocalStorage('mono_game_mono_streaks', {});
  const [wordRevealed, setWordRevealed] = useState(false);

  useEffect(() => {
    if (gameData) {
      setScreen(currentPlayerIndex < gameData.players.length ? 'reveal' : 'playing');
    }
  }, []);

  const startGame = useCallback(async () => {
    const allWords = [...new Set(selectedThemes.flatMap(theme => {
      if (THEMES[theme]) return THEMES[theme];
      if (customLists[theme]) return customLists[theme];
      return [];
    }))];

    if (allWords.length === 0) {
      alert('No hay palabras en los temas seleccionados');
      return;
    }

    const selectedWord = allWords[Math.floor(Math.random() * allWords.length)];
    const finalPlayerNames = playerNames.slice(0, numPlayers).map((name, index) =>
      name.trim() ? name : `Jugador ${index + 1}`
    );
    const finalPlayerIds = Array.from(
      { length: numPlayers },
      (_, index) => playerIds[index] || `legacy-player-${index}`
    );

    const monoIds = selectMonos(finalPlayerIds, numMonos, monoStreaks);
    const nextStreaks = Object.fromEntries(finalPlayerIds.map(id => [
      id,
      monoIds.includes(id) ? (monoStreaks[id] || 0) + 1 : 0
    ]));
    setMonoStreaks(nextStreaks);

    const firstPlayerId = selectFirstSpeaker(finalPlayerIds, monoIds);
    const playerOrderIds = createTurnOrder(finalPlayerIds, firstPlayerId, turnDirection);
    const playerOrder = playerOrderIds.map(id => finalPlayerIds.indexOf(id));

    let monoHints = [];
    if (showMonoHints && numMonos > 0) {
      monoHints = await generateHints(selectedWord, numMonos);
    }

    setGameData({
      word: selectedWord,
      monoIndices: monoIds.map(id => finalPlayerIds.indexOf(id)),
      monoHints,
      players: finalPlayerNames,
      playerIds: finalPlayerIds,
      playerOrder,
      turnDirection,
      showMonoHints
    });
    setCurrentPlayerIndex(0);
    setWordRevealed(false);
    setScreen('reveal');
  }, [
    selectedThemes,
    playerNames,
    playerIds,
    numPlayers,
    numMonos,
    setScreen,
    customLists,
    monoStreaks,
    setMonoStreaks,
    turnDirection,
    showMonoHints,
    setGameData,
    setCurrentPlayerIndex
  ]);

  const showWord = useCallback(() => {
    setWordRevealed(true);
  }, []);

  const nextPlayer = useCallback(() => {
    if (currentPlayerIndex < numPlayers - 1) {
      setCurrentPlayerIndex(prev => prev + 1);
      setWordRevealed(false);
    } else {
      setScreen('playing');
    }
  }, [currentPlayerIndex, numPlayers, setScreen, setCurrentPlayerIndex]);

  const resetGame = useCallback(() => {
    setScreen('setup');
    setCurrentPlayerIndex(0);
    setGameData(null);
    setWordRevealed(false);
  }, [setScreen, setCurrentPlayerIndex, setGameData]);

  const isMono = gameData && gameData.monoIndices.includes(currentPlayerIndex);

  return {
    currentPlayerIndex,
    gameData,
    wordRevealed,
    startGame,
    showWord,
    nextPlayer,
    resetGame,
    isMono
  };
};
