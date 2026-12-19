/**
 * Game logic handlers
 */
const { isWordValid } = require('../utils/wordValidation.cjs');
const { getNextActivePlayerIndex } = require('./utils.cjs');
const { selectMonos, selectFirstSpeaker, createPlayerOrder } = require('./monoSelection.cjs');

function setupGameHandlers(socket, roomManager) {

  socket.on('startGame', ({ roomId, words, numMonos }) => {
    const room = roomManager.getRoom(roomId);
    if (room && room.hostId === socket.id && room.players.length >= 3) {
      const settings = room.settings;
      room.status = settings.type === 'chat' ? 'chat_playing' : 'playing';

      // Select Word from the provided words array (includes built-in and contributed themes)
      const wordsArray = (words && words.length > 0) ? words : ['MONO'];
      const word = wordsArray[Math.floor(Math.random() * wordsArray.length)];

      const playerIds = room.players.map(player => player.playerId);
      const numMonosToAssign = Math.min(
        numMonos || settings.numMonos || 1,
        playerIds.length
      );
      const previousStreaks = room.monoStreaks || {};
      const monoIds = selectMonos(playerIds, numMonosToAssign, previousStreaks);
      room.monoStreaks = Object.fromEntries(playerIds.map(playerId => [
        playerId,
        monoIds.includes(playerId) ? (previousStreaks[playerId] || 0) + 1 : 0
      ]));

      const firstPlayerId = selectFirstSpeaker(playerIds, monoIds);
      const turnDirection = settings.type === 'in_person' ? settings.turnDirection : 'random';
      const playerOrderIds = createPlayerOrder(playerIds, firstPlayerId, turnDirection);

      room.gameData = {
        state: 'playing',
        word: word,
        monoIds: monoIds,
        playerOrderIds: playerOrderIds,
        currentTurnIndex: 0,
        hints: [],
        votes: {},
        winner: null,
        winnerNames: [],
        monoGuessResult: null
      };

      roomManager.emitToRoom(roomId, 'gameStarted', room);
      roomManager.broadcastRoomStatus(roomId);
      roomManager.broadcastRoomList();
    }
  });

  socket.on('submitHint', ({ roomId, hint }) => {
    const room = roomManager.getRoom(roomId);
    if (room && room.gameData && room.gameData.state === 'playing') {
      const currentPlayerIds = room.gameData.playerOrderIds;
      const currentTurnId = currentPlayerIds[room.gameData.currentTurnIndex];
      const player = room.players.find(p => p.id === socket.id);

      if (player && player.playerId === currentTurnId) {
        room.gameData.hints.push({
          playerId: player.playerId,
          player: player.name,
          text: hint
        });

        const activePlayers = room.players.filter(p => p.connected !== false);
        const allHinted = activePlayers.every(p =>
          room.gameData.hints.some(h => h.playerId === p.playerId)
        );

        if (allHinted) {
          room.gameData.state = 'voting';
        } else {
          room.gameData.currentTurnIndex = getNextActivePlayerIndex(room, room.gameData.currentTurnIndex);
        }

        roomManager.emitToRoom(roomId, 'gameDataUpdated', room.gameData);
      }
    }
  });

  socket.on('finishTurn', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);
    if (room && room.gameData && room.gameData.state === 'playing') {
      const currentPlayerId = room.gameData.playerOrderIds[room.gameData.currentTurnIndex];
      const player = room.players.find(p => p.id === socket.id);

      if (player && (player.playerId === currentPlayerId || room.hostId === socket.id)) {
        room.gameData.currentTurnIndex = getNextActivePlayerIndex(room, room.gameData.currentTurnIndex);
        roomManager.emitToRoom(roomId, 'gameDataUpdated', room.gameData);
      }
    }
  });

  socket.on('submitVote', ({ roomId, voteIds }) => {
    console.log(`[DEBUG] submitVote called for room ${roomId} by socket ${socket.id}`);
    const room = roomManager.getRoom(roomId);
    if (room && room.gameData && room.gameData.state === 'voting') {
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        room.gameData.votes[player.playerId] = voteIds;

        const activePlayers = room.players.filter(p => p.connected !== false);
        const votesCast = Object.keys(room.gameData.votes).length;

        console.log(`Voting Progress: ${votesCast}/${activePlayers.length} active players voted.`);

        if (votesCast >= activePlayers.length) {
          // Tally votes
          const voteCounts = {};
          Object.values(room.gameData.votes).flat().forEach(targetId => {
            voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
          });

          const sortedTargets = Object.entries(voteCounts).sort((a, b) => b[1] - a[1]);
          if (sortedTargets.length > 0) {
            const highestVoteCount = sortedTargets[0][1];
            const mostVotedIds = sortedTargets.filter(pair => pair[1] === highestVoteCount).map(pair => pair[0]);

            const caughtMonoIds = mostVotedIds.filter(id => room.gameData.monoIds.includes(id));
            const escapedMonoIds = room.gameData.monoIds.filter(id => !mostVotedIds.includes(id));

            room.gameData.caughtMonoIds = caughtMonoIds;
            room.gameData.escapedMonoIds = escapedMonoIds;

            console.log('Voting Result:', {
              mostVotedIds,
              monoIds: room.gameData.monoIds,
              caughtMonoIds,
              escapedMonoIds
            });

            if (caughtMonoIds.length > 0) {
              console.log('One or more Monos caught! Switching to mono_guessing');
              room.gameData.state = 'mono_guessing';
            } else {
              console.log('No Mono caught! Monos win.');
              room.gameData.state = 'results';
              room.gameData.winner = 'monos';
              room.gameData.winnerNames = room.players
                .filter(p => room.gameData.monoIds.includes(p.playerId))
                .map(p => p.name);
            }
          } else {
            room.gameData.state = 'results';
            room.gameData.winner = 'monos';
            room.gameData.winnerNames = room.players
              .filter(p => room.gameData.monoIds.includes(p.playerId))
              .map(p => p.name);
          }

          roomManager.emitToRoom(roomId, 'gameDataUpdated', room.gameData);
        } else {
          roomManager.emitToRoom(roomId, 'gameDataUpdated', room.gameData);
        }

      } else {
        console.log(`submitVote: Player not found for socket ${socket.id} in room ${roomId}.`);
      }
    }
  });

  socket.on('submitMonoGuess', ({ roomId, guess }) => {
    const room = roomManager.getRoom(roomId);
    if (room && room.gameData && room.gameData.state === 'mono_guessing') {
      const player = room.players.find(p => p.id === socket.id);
      if (player && room.gameData.monoIds.includes(player.playerId)) {
        const correct = isWordValid(guess, room.gameData.word);
        room.gameData.monoGuessResult = { guess, correct };
        room.gameData.state = 'results';

        if (correct) {
          room.gameData.winner = 'monos';
          const escapedNames = room.players
            .filter(p => room.gameData.escapedMonoIds.includes(p.playerId))
            .map(p => p.name);
          room.gameData.winnerNames = [...escapedNames, player.name];
        } else {
          if (room.gameData.escapedMonoIds.length > 0) {
            room.gameData.winner = 'monos';
            room.gameData.winnerNames = room.players
              .filter(p => room.gameData.escapedMonoIds.includes(p.playerId))
              .map(p => p.name);
          } else {
            room.gameData.winner = 'civilians';
            room.gameData.winnerNames = room.players
              .filter(p => !room.gameData.monoIds.includes(p.playerId))
              .map(p => p.name);
          }
        }
        roomManager.emitToRoom(roomId, 'gameDataUpdated', room.gameData);
      }
    }
  });

  socket.on('resetGame', ({ roomId }) => {
    const room = roomManager.getRoom(roomId);
    if (room && room.hostId === socket.id) {
      room.gameData = null;
      room.status = 'waiting';
      roomManager.emitToRoom(roomId, 'gameReset', room);
      roomManager.broadcastRoomStatus(roomId);
      roomManager.broadcastRoomList();
    }
  });
}

module.exports = { setupGameHandlers };
