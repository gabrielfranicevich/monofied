import { MessageSquare, Users } from "../../Icons";
import InputField from "../../shared/InputField";
import PlayerCounter from "../../shared/PlayerCounter";

const CreateGameForm = ({
  playerName,
  setPlayerName,
  newGameSettings,
  setNewGameSettings,
  onSubmit,
  getRandomName,
}) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter") onSubmit();
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-6 pr-2">
      {/* Host Name */}
      <InputField
        label="Tu Nombre"
        value={playerName}
        onChange={(e) => setPlayerName(e.target.value)}
        placeholder="Tu nombre (Host)"
        autoFocus
        onKeyDown={handleKeyDown}
        className="p-4 rounded-2xl text-lg" // Custom large style
      />

      {/* Game Name */}
      <InputField
        label="Nombre de la Partida"
        value={newGameSettings.name}
        onChange={(e) =>
          setNewGameSettings({ ...newGameSettings, name: e.target.value })
        }
        placeholder="Ej: Papus :v"
        onKeyDown={handleKeyDown}
        className="p-4 rounded-2xl text-lg" // Custom large style
      />

      {/* Players Count */}
      <div className="space-y-2">
        <div className="flex items-center justify-between ml-1">
          <label className="text-sm font-bold text-brand-wood uppercase tracking-wider">
            Cantidad de Jugadores
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={newGameSettings.players === 2}
              onChange={(e) =>
                setNewGameSettings((s) => ({
                  ...s,
                  players: e.target.checked ? 2 : 3,
                }))
              }
              className="w-4 h-4 accent-brand-bronze"
            />
            <span className="text-xs font-bold text-brand-wood/70">
              Ilimitados
            </span>
          </label>
        </div>
        <PlayerCounter
          count={newGameSettings.players === 2 ? "∞" : newGameSettings.players}
          onIncrement={() =>
            setNewGameSettings((s) => ({ ...s, players: s.players + 1 }))
          }
          onDecrement={() =>
            setNewGameSettings((s) => ({
              ...s,
              players: Math.max(3, s.players - 1),
            }))
          }
          min={3}
          accordion={false}
        />
      </div>

      {/* Game Type */}
      <div className="space-y-3">
        <label className="text-sm font-bold text-brand-wood uppercase tracking-wider ml-1">
          Tipo de Juego
        </label>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() =>
              setNewGameSettings({ ...newGameSettings, type: "chat" })
            }
            className={`p-3 rounded-xl border-2 text-center transition-all ${newGameSettings.type === "chat"
              ? "bg-brand-wood text-white border-brand-dark shadow-[3px_3px_0px_0px_#2C1810]"
              : "bg-white text-brand-wood border-brand-wood/20 hover:border-brand-wood/50"
              }`}
          >
            <div className="flex flex-col items-center gap-2">
              <div className={`p-2 rounded-lg transition-colors ${newGameSettings.type === "chat"
                ? "bg-white/20"
                : "bg-brand-wood/10"
                }`}>
                <MessageSquare size={20} />
              </div>
              <span className="font-bold text-sm uppercase tracking-wider">
                Chat
              </span>
            </div>
          </button>
          <button
            onClick={() =>
              setNewGameSettings({ ...newGameSettings, type: "in_person" })
            }
            className={`p-3 rounded-xl border-2 text-center transition-all ${newGameSettings.type === "in_person"
              ? "bg-brand-wood text-white border-brand-dark shadow-[3px_3px_0px_0px_#2C1810]"
              : "bg-white text-brand-wood border-brand-wood/20 hover:border-brand-wood/50"
              }`}
          >
            <div className="flex flex-col items-center gap-2">
              <div className={`p-2 rounded-lg transition-colors ${newGameSettings.type === "in_person"
                ? "bg-white/20"
                : "bg-brand-wood/10"
                }`}>
                <Users size={20} />
              </div>
              <span className="font-bold text-sm uppercase tracking-wider">
                En persona
              </span>
            </div>
          </button>
        </div>

      </div>

      {newGameSettings.type === "in_person" && (
        <div className="space-y-3">
          <label className="block text-sm font-bold text-brand-wood uppercase tracking-wider">
            Orden de turnos
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setNewGameSettings(s => ({ ...s, turnDirection: "random" }))}
              className={`p-3 rounded-xl border-2 font-bold transition-all ${newGameSettings.turnDirection !== "right_to_left"
                ? "bg-brand-wood text-white border-brand-dark"
                : "bg-white text-brand-wood border-brand-wood/20"}`}
            >
              Aleatorio
            </button>
            <button
              type="button"
              onClick={() => setNewGameSettings(s => ({ ...s, turnDirection: "right_to_left" }))}
              className={`p-3 rounded-xl border-2 font-bold transition-all ${newGameSettings.turnDirection === "right_to_left"
                ? "bg-brand-wood text-white border-brand-dark"
                : "bg-white text-brand-wood border-brand-wood/20"}`}
            >
              Derecha a izquierda
            </button>
          </div>
          {newGameSettings.turnDirection === "right_to_left" && (
            <p className="text-xs text-brand-wood/60">
              Se sortea quién empieza y luego sigue el jugador de su derecha.
            </p>
          )}
        </div>
      )}

      {/* Hints toggle — compact inline row */}
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-bold text-brand-wood/70 uppercase tracking-wide">Pistas para monos</span>
        <button
          onClick={() => setNewGameSettings({ ...newGameSettings, showMonoHints: !newGameSettings.showMonoHints })}
          className={`w-11 h-6 rounded-full p-0.5 transition-colors border-2 border-brand-wood ${newGameSettings.showMonoHints ? 'bg-brand-pastel-mint' : 'bg-brand-wood/20'}`}
        >
          <div className={`w-4 h-4 rounded-full bg-white border-2 border-brand-wood transition-transform ${newGameSettings.showMonoHints ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>
    </div>
  );
};

export default CreateGameForm;
