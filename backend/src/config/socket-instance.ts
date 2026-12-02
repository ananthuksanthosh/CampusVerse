import { Server } from 'socket.io';

let io: Server | null = null;

export function setIo(instance: Server) {
  io = instance;
}

export function getIo(): Server {
  if (!io) {
    throw new Error('Socket.IO instance not initialized');
  }
  return io;
}

export { io };
