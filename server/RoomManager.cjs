/**
 * RoomManager - Centralizes room state management and broadcasting
 */
const { generateRoomCode, getIpSubnet, sanitizeName } = require('./utils.cjs');

class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = {};
    this.lanSubscribers = new Map();
  }

  // --- Read Methods ---

  getRoom(roomId) {
    return this.rooms[roomId];
  }

  getAllRooms() {
    return Object.values(this.rooms);
  }

  getRoomsList() {
    return Object.values(this.rooms)
      .filter(r => !r.isPrivate)
      .map(r => ({
        id: r.id,
        name: r.roomName || r.players[0].name,
        players: r.players.length,
        maxPlayers: r.settings.players,
        type: r.settings.type,
        status: r.status
      }));
  }

  // --- Broadcasting ---

  broadcastRoomList() {
    this.io.emit('roomList', this.getRoomsList());
    this.broadcastLanGamesList();
  }

  broadcastRoomUpdate(roomId) {
    const room = this.rooms[roomId];
    if (room) {
      this.io.to(roomId).emit('roomUpdated', room);
    }
    this.broadcastRoomStatus(roomId);
  }

  getRoomStatus(roomId) {
    const room = this.rooms[roomId];
    if (!room) {
      return { exists: false, error: 'La sala no existe' };
    }

    if (room.players.length >= room.settings.players && room.settings.players !== 2) {
      return { exists: true, full: true, error: 'La sala está llena' };
    }

    return {
      exists: true,
      full: false,
      room: {
        id: room.id,
        roomName: room.roomName,
        players: room.players.map(({ name }) => ({ name })),
        settings: {
          players: room.settings.players,
          type: room.settings.type
        }
      }
    };
  }

  emitRoomStatus(socket, roomId) {
    socket.emit('roomStatus', this.getRoomStatus(roomId));
  }

  broadcastRoomStatus(roomId) {
    this.io.to(`room-status:${roomId}`).emit('roomStatus', this.getRoomStatus(roomId));
  }

  subscribeToLanGames(socket, clientIp, localIp) {
    this.lanSubscribers.set(socket.id, { socket, clientIp, localIp });
    this.emitLanGamesList(socket, clientIp, localIp);
  }

  unsubscribeFromLanGames(socketId) {
    this.lanSubscribers.delete(socketId);
  }

  emitLanGamesList(socket, clientIp, localIp) {
    const requesterPublicSubnet = getIpSubnet(clientIp);
    const requesterLocalSubnet = getIpSubnet(localIp);

    const lanGames = this.getAllRooms()
      .filter(room => {
        const roomLocalSubnet = getIpSubnet(room.creatorLocalIp);
        const roomPublicSubnet = getIpSubnet(room.creatorPublicIp);

        return Boolean(
          (requesterLocalSubnet && roomLocalSubnet && requesterLocalSubnet === roomLocalSubnet) ||
          (requesterPublicSubnet && roomPublicSubnet && requesterPublicSubnet === roomPublicSubnet)
        );
      })
      .map(room => ({
        id: room.id,
        name: room.roomName || room.players[0].name,
        players: room.players.length,
        maxPlayers: room.settings.players,
        type: room.settings.type,
        status: room.status
      }));

    socket.emit('lanGamesList', lanGames);
  }

  broadcastLanGamesList() {
    for (const { socket, clientIp, localIp } of this.lanSubscribers.values()) {
      if (socket.connected) {
        this.emitLanGamesList(socket, clientIp, localIp);
      } else {
        this.unsubscribeFromLanGames(socket.id);
      }
    }
  }

  emitToRoom(roomId, event, data) {
    this.io.to(roomId).emit(event, data);
  }

  // --- Room Lifecycle ---

  createRoom({ socket, playerName, playerId, roomName, settings, clientIp, localIp }) {
    const safeName = sanitizeName(playerName);
    const roomId = generateRoomCode();

    this.rooms[roomId] = {
      id: roomId,
      hostId: socket.id,
      hostPlayerId: playerId,
      players: [{ id: socket.id, playerId, name: safeName, score: 0 }],
      roomName: roomName || safeName,
      gameData: null,
      status: 'waiting',
      creatorPublicIp: clientIp,
      creatorLocalIp: localIp || null,
      contributedThemes: [],
      monoStreaks: {},
      isPrivate: settings?.isPrivate || false,
      settings: {
        players: Number(settings?.players) || 2,
        type: settings?.type || 'in_person',
        turnDirection: settings?.type === 'in_person' && settings?.turnDirection === 'right_to_left' ? 'right_to_left' : 'random',
        showMonoHints: settings?.showMonoHints !== false,
        numMonos: 1,
        selectedThemes: ['básico']
      }
    };

    socket.join(roomId);
    socket.emit('roomCreated', this.rooms[roomId]);
    this.broadcastRoomList();
    this.broadcastRoomStatus(roomId);
    console.log(`Room ${roomId} created by ${socket.id} (${safeName})`);

    return this.rooms[roomId];
  }

  deleteRoom(roomId, reason = 'Room deleted') {
    if (this.rooms[roomId]) {
      delete this.rooms[roomId];
      console.log(`${reason}: ${roomId}`);
      this.broadcastRoomList();
      this.broadcastRoomStatus(roomId);
    }
  }

  // --- Player Management ---

  joinRoom(socket, { roomId, playerName, playerId }) {
    const room = this.rooms[roomId.toUpperCase()];
    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }

    const existingPlayer = room.players.find(p => p.playerId === playerId);

    if (existingPlayer) {
      existingPlayer.id = socket.id;
      existingPlayer.connected = true;
      socket.join(room.id);
      socket.emit('roomJoined', room);
      this.broadcastRoomUpdate(room.id);
      return;
    }

    if (room.players.length >= room.settings.players && room.settings.players !== 2) {
      socket.emit('error', 'Room is full');
      return;
    }

    const safeName = sanitizeName(playerName);
    room.players.push({ id: socket.id, playerId, name: safeName, score: 0 });
    socket.join(room.id);

    socket.emit('roomJoined', room);
    this.broadcastRoomUpdate(room.id);
    this.broadcastRoomList();
    console.log(`${safeName} joined room ${roomId}`);
  }

  leaveRoom(socket, roomId, playerId) {
    const room = this.getRoom(roomId);
    if (!room) return;

    const playerIndex = room.players.findIndex(p => p.playerId === playerId || p.id === socket.id);
    if (playerIndex !== -1) {
      const player = room.players[playerIndex];
      const isHost = room.hostPlayerId === player.playerId || room.hostId === socket.id;

      if (isHost) {
        this.emitToRoom(roomId, 'roomClosed', { message: 'El anfitrión ha salido. La sala se ha cerrado.' });
        this.deleteRoom(roomId, 'Room deleted (host left)');
      } else {
        room.players.splice(playerIndex, 1);
        if (room.players.length === 0) {
          this.deleteRoom(roomId, 'Room deleted (empty)');
        } else {
          this.broadcastRoomUpdate(roomId);
        }
      }
      socket.leave(roomId);
      this.broadcastRoomList();
    }
  }
}

module.exports = RoomManager;
