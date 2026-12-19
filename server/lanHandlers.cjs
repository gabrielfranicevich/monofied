/**
 * LAN discovery handlers
 */
function setupLanHandlers(socket, roomManager, clientIp) {
  socket.on('requestLanGames', ({ localIp }) => {
    roomManager.subscribeToLanGames(socket, clientIp, localIp);
  });

  socket.on('disconnect', () => {
    roomManager.unsubscribeFromLanGames(socket.id);
  });
}

module.exports = { setupLanHandlers };
