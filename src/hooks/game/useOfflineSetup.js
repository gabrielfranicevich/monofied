import { useCallback } from 'react';
import { useLocalStorage } from '../useLocalStorage';
import { SUSTANTIVOS, ADJETIVOS } from '../../data/constants';
import { calculateMaxMonos } from '../../utils/gameLogic';

const createPlayerId = () => `player-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const useOfflineSetup = () => {
  const [selectedThemes, setSelectedThemes] = useLocalStorage('mono_setup_themes', ['básico']);
  const [numPlayers, setNumPlayers] = useLocalStorage('mono_setup_players', 3);
  const [numMonos, setNumMonos] = useLocalStorage('mono_setup_monos', 1);
  const [playerNames, setPlayerNames] = useLocalStorage('mono_setup_names', ['', '', '']);
  const [playerIds, setPlayerIds] = useLocalStorage('mono_setup_player_ids', []);
  const [showMonoHints, setShowMonoHints] = useLocalStorage('mono_setup_hints', true);
  const [turnDirection, setTurnDirection] = useLocalStorage('mono_setup_turn_direction', 'random');

  const normalizedPlayerIds = Array.from(
    { length: numPlayers },
    (_, index) => playerIds[index] || `legacy-player-${index}`
  );
  const maxMonos = calculateMaxMonos(numPlayers);

  const toggleTheme = useCallback((theme) => {
    setSelectedThemes(prev => {
      if (prev.includes(theme)) {
        return prev.length > 1 ? prev.filter(item => item !== theme) : prev;
      }
      return [...prev, theme];
    });
  }, [setSelectedThemes]);

  const updatePlayerName = useCallback((index, name) => {
    setPlayerNames(prev => {
      const next = [...prev];
      next[index] = name;
      return next;
    });
  }, [setPlayerNames]);

  const getRandomName = useCallback(() => {
    const sustantivo = SUSTANTIVOS[Math.floor(Math.random() * SUSTANTIVOS.length)];
    const adjetivo = ADJETIVOS[Math.floor(Math.random() * ADJETIVOS.length)];
    return `${sustantivo} ${adjetivo}`;
  }, []);

  const generateRandomName = useCallback((index) => {
    updatePlayerName(index, getRandomName());
  }, [updatePlayerName, getRandomName]);

  const addPlayer = useCallback(() => {
    const nextCount = numPlayers + 1;
    setNumPlayers(nextCount);
    setPlayerNames(prev => [...prev, '']);
    setPlayerIds([...normalizedPlayerIds, createPlayerId()]);

    const nextMaxMonos = calculateMaxMonos(nextCount);
    if (numMonos > nextMaxMonos) setNumMonos(nextMaxMonos);
  }, [numPlayers, numMonos, normalizedPlayerIds, setNumPlayers, setPlayerNames, setPlayerIds, setNumMonos]);

  const removePlayer = useCallback(() => {
    if (numPlayers <= 3) return;
    const nextCount = numPlayers - 1;
    setNumPlayers(nextCount);
    setPlayerNames(prev => prev.slice(0, -1));
    setPlayerIds(normalizedPlayerIds.slice(0, -1));

    const nextMaxMonos = calculateMaxMonos(nextCount);
    if (numMonos > nextMaxMonos) setNumMonos(nextMaxMonos);
  }, [numPlayers, numMonos, normalizedPlayerIds, setNumPlayers, setPlayerNames, setPlayerIds, setNumMonos]);

  const removePlayerAt = useCallback((index) => {
    if (numPlayers <= 3) return;
    const nextCount = numPlayers - 1;
    setNumPlayers(nextCount);
    setPlayerNames(prev => prev.filter((_, currentIndex) => currentIndex !== index));
    setPlayerIds(normalizedPlayerIds.filter((_, currentIndex) => currentIndex !== index));

    const nextMaxMonos = calculateMaxMonos(nextCount);
    if (numMonos > nextMaxMonos) setNumMonos(nextMaxMonos);
  }, [numPlayers, numMonos, normalizedPlayerIds, setNumPlayers, setPlayerNames, setPlayerIds, setNumMonos]);

  const reorderPlayer = useCallback((fromIndex, toIndex) => {
    setPlayerNames(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
    setPlayerIds(prev => {
      const next = Array.from(
        { length: numPlayers },
        (_, index) => prev[index] || normalizedPlayerIds[index]
      );
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, [normalizedPlayerIds, setPlayerNames, setPlayerIds]);

  const addMono = useCallback(() => {
    if (numMonos < maxMonos) setNumMonos(numMonos + 1);
  }, [numMonos, maxMonos, setNumMonos]);

  const removeMono = useCallback(() => {
    if (numMonos > 1) setNumMonos(numMonos - 1);
  }, [numMonos, setNumMonos]);

  return {
    selectedThemes,
    numPlayers,
    numMonos,
    maxMonos,
    playerNames,
    playerIds: normalizedPlayerIds,
    showMonoHints,
    setShowMonoHints,
    turnDirection,
    setTurnDirection,
    toggleTheme,
    updatePlayerName,
    generateRandomName,
    addPlayer,
    removePlayer,
    removePlayerAt,
    reorderPlayer,
    addMono,
    removeMono,
    getRandomName
  };
};
