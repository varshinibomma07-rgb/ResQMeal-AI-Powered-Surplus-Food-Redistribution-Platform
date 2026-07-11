// Singleton Socket.IO instance shared across backend modules
let _io = null;

/**
 * Store the Socket.IO server instance (called once from server.js)
 */
export const setIO = (io) => {
  _io = io;
};

/**
 * Retrieve the stored Socket.IO instance (called from route handlers)
 */
export const getIO = () => _io;
