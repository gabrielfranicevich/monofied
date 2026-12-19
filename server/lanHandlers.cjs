/**
 * LAN discovery handlers
 */
function setupLanHandlers(socket, roomManager, clientIp) {
  socket.on('watchLanGames', ({ localIp }) => {
    roomManager.subscribeToLanGames(socket, clientIp, localIp);
  });

  socket.on('unwatchLanGames', () => {
    roomManager.unsubscribeFromLanGames(socket.id);
  });

  socket.on('disconnect', () => {
    roomManager.unsubscribeFromLanGames(socket.id);
  });
}

module.exports = { setupLanHandlers };
