import { useState, useEffect } from 'react';
import { ArrowLeft, Users } from '../Icons';
import JoinGameForm from './lobby/JoinGameForm';
import GameCodeInput from './lobby/GameCodeInput';
import GameListSection from './lobby/GameListSection';

const OnlineLobbyScreen = ({ setScreen, onlineGames = [], lanGames = [],
  joinOnlineGame, playerName,
  setPlayerName, roomIdFromUrl, clearRoomId, socket, getRandomName, localIp }) => {
  const [roomStatus, setRoomStatus] = useState(null);
  const [checkingRoom, setCheckingRoom] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [lanGamesExpanded, setLanGamesExpanded] = useState(true);
  const [onlineGamesExpanded, setOnlineGamesExpanded] = useState(true);

  const targetRoomId = roomIdFromUrl || selectedRoomId;

  // Keep the LAN discovery subscription alive across reconnects.
  useEffect(() => {
    if (!socket) return;

    const subscribeToLanGames = () => {
      socket.emit('watchLanGames', { localIp });
    };

    socket.on('connect', subscribeToLanGames);
    if (socket.connected) subscribeToLanGames();

    return () => {
      socket.off('connect', subscribeToLanGames);
      if (socket.connected) socket.emit('unwatchLanGames');
    };
  }, [socket, localIp]);

  // Subscribe to live room availability while a room is selected.
  useEffect(() => {
    if (!targetRoomId || !socket) {
      setRoomStatus(null);
      setCheckingRoom(false);
      return;
    }

    setRoomStatus(null);
    setCheckingRoom(true);

    const handleRoomStatus = (status) => {
      setRoomStatus(status);
      setCheckingRoom(false);
    };

    const subscribeToRoomStatus = () => {
      socket.emit('watchRoomStatus', { roomId: targetRoomId });
    };

    socket.on('roomStatus', handleRoomStatus);
    socket.on('connect', subscribeToRoomStatus);
    if (socket.connected) subscribeToRoomStatus();

    return () => {
      socket.off('roomStatus', handleRoomStatus);
      socket.off('connect', subscribeToRoomStatus);
      if (socket.connected) {
        socket.emit('unwatchRoomStatus', { roomId: targetRoomId });
      }
    };
  }, [targetRoomId, socket]);

  const safeLanGames = Array.isArray(lanGames) ? lanGames : [];
  const lanGameIds = new Set(safeLanGames.map(g => g.id));
  const safeOnlineGames = (Array.isArray(onlineGames) ? onlineGames : [])
    .filter(g => !lanGameIds.has(g.id));
  const showDirectJoin = !!roomIdFromUrl || !!selectedRoomId;



  return (
    <div className="p-6 relative z-10 h-full flex flex-col">
      <div className="relative mb-6 flex items-center justify-center">
        <button
          onClick={() => {
            if (showDirectJoin) {
              if (roomIdFromUrl && clearRoomId) {
                clearRoomId();
              } else {
                setSelectedRoomId(null);
              }
            } else {
              setScreen('home');
              window.history.pushState(null, '', '/');
            }
          }}
          className="absolute left-0 p-2 rounded-xl hover:bg-brand-wood/10 text-brand-wood transition-all active:scale-95"
          title="Volver al inicio"
        >
          <ArrowLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold text-brand-wood tracking-wider drop-shadow-sm">
          {showDirectJoin ? 'UNIRSE A PARTIDA' : 'PARTIDAS ONLINE'}
        </h1>
      </div>

      {showDirectJoin ? (
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <JoinGameForm
            checkingRoom={checkingRoom}
            roomStatus={roomStatus}
            targetRoomId={targetRoomId}
            playerName={playerName}
            setPlayerName={setPlayerName}
            joinOnlineGame={joinOnlineGame}
            getRandomName={getRandomName}
          />
        </div>
      ) : (
        <>
          {/* Game Code Input - Fixed at top, always visible */}
          <GameCodeInput onJoin={setSelectedRoomId} />

          {/* Scrollable game lists */}
          <div className="flex-1 mb-6 overflow-y-auto">
            {/* LAN Games Section */}
            <GameListSection
              title="Partidas LAN Disponibles"
              subtitle={`${safeLanGames.length} partida${safeLanGames.length !== 1 ? 's' : ''} en tu red`}
              icon={<Users size={20} />}
              games={safeLanGames}
              isExpanded={lanGamesExpanded}
              onToggle={() => setLanGamesExpanded(!lanGamesExpanded)}
              onJoin={setSelectedRoomId}
              headerClassName="bg-brand-pastel-mint"
            />

            {/* All Online Games Section */}
            <GameListSection
              title="Partidas Disponibles"
              icon={<Users size={20} />}
              games={safeOnlineGames}
              isExpanded={onlineGamesExpanded}
              onToggle={() => setOnlineGamesExpanded(!onlineGamesExpanded)}
              onJoin={setSelectedRoomId}
            />
          </div>

          <button
            onClick={() => setScreen('online_create')}
            className="w-full bg-brand-wood text-white py-5 rounded-2xl font-bold text-xl shadow-[4px_4px_0px_0px_#2C1810] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_#2C1810] active:translate-y-1 active:shadow-[2px_2px_0px_0px_#2C1810] transition-all flex items-center justify-center gap-3 border-2 border-brand-dark"
          >
            <div className="bg-white/20 p-1 rounded-lg">
              <Users size={24} />
            </div>
            CREAR PARTIDA
          </button>
        </>
      )}
    </div>
  );
};

export default OnlineLobbyScreen;
