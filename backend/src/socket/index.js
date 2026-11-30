// src/socket/index.js
const { Server } = require('socket.io');
const { verifyToken } = require('../middleware/auth');
const { ActiveStay } = require('../models');
const logger = require('../utils/logger');

let io = null;
const guestSockets = new Map();
const adminSockets = new Set();

const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        path: '/socket.io'
    });

    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication required'));
        }
        const decoded = verifyToken(token);
        if (!decoded) {
            return next(new Error('Invalid token'));
        }
        socket.user = decoded;
        next();
    });

    io.on('connection', (socket) => {
        const userId = socket.user.id;
        const userType = socket.user.type;
        
        logger.info(`Socket connected: ${socket.id} (${userType}: ${userId})`);

        if (userType === 'guest') {
            guestSockets.set(userId, socket.id);
            socket.emit('guest:connected', { userId });
        }

        if (userType === 'admin') {
            adminSockets.add(socket.id);
            socket.emit('admin:connected', { userId });
        }

        socket.on('join:room', async (data) => {
            const { roomId } = data;
            if (userType === 'guest') {
                const stay = await ActiveStay.findOne({
                    where: { guest_id: userId, room_id: roomId, is_active: true }
                });
                if (!stay) {
                    socket.emit('error', { message: 'Access denied to this room' });
                    return;
                }
            }
            socket.join(`room_${roomId}`);
            socket.roomId = roomId;
            logger.info(`Socket ${socket.id} joined room ${roomId}`);
            socket.emit('joined:room', { roomId, success: true });
        });

        socket.on('leave:room', () => {
            if (socket.roomId) {
                socket.leave(`room_${socket.roomId}`);
                logger.info(`Socket ${socket.id} left room ${socket.roomId}`);
                socket.roomId = null;
            }
        });

        socket.on('guest:call', async (data) => {
            const { type, roomId, guestId, message } = data;
            io.emit('notification:new', {
                type,
                roomId,
                guestId,
                message,
                time: new Date()
            });
            logger.info(`📞 ${type} call from Room ${roomId}: ${message}`);
        });

        socket.on('ping', () => {
            socket.emit('pong');
        });

        socket.on('disconnect', () => {
            logger.info(`Socket disconnected: ${socket.id}`);
            if (userType === 'guest') {
                guestSockets.delete(userId);
            }
            if (userType === 'admin') {
                adminSockets.delete(socket.id);
            }
        });
    });

    logger.info('✅ Socket.IO server initialized');
    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error('Socket.IO not initialized');
    }
    return io;
};

const emitToRoom = (roomId, event, data) => {
    if (!io) return;
    io.to(`room_${roomId}`).emit(event, data);
};

const emitToGuest = (guestId, event, data) => {
    if (!io) return;
    const socketId = guestSockets.get(guestId);
    if (socketId) {
        io.to(socketId).emit(event, data);
    }
};

const emitToAdmins = (event, data) => {
    if (!io) return;
    for (const socketId of adminSockets) {
        io.to(socketId).emit(event, data);
    }
};

const emitGlobal = (event, data) => {
    if (!io) return;
    io.emit(event, data);
};

module.exports = {
    initSocket,
    getIO,
    emitToRoom,
    emitToGuest,
    emitToAdmins,
    emitGlobal
};