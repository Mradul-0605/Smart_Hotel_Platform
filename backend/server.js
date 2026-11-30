const dotenv = require('dotenv');
dotenv.config();

const { createServer } = require('http');
const app = require('./src/app');
const { initSocket } = require('./src/socket');
const { sequelize } = require('./src/models');
const logger = require('./src/utils/logger');
const { initializeProviders } = require('./src/providers');
const { startScheduler } = require('./src/jobs/scheduler');
const deviceSyncService = require('./src/services/device/DeviceSyncService');

const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);

// Initialize Socket.IO
const io = initSocket(httpServer);

// Start server
httpServer.listen(PORT, async () => {
    try {
        await sequelize.authenticate();
        logger.info('✅ Database connected');
        
        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync({ alter: true });
            logger.info('✅ Database synced');
        }
        
        // Initialize providers
        await initializeProviders();
        
        // Start DeviceSyncService (real-time state synchronization)
        await deviceSyncService.start();
        
        // Start background jobs
        startScheduler();
        
        logger.info(`🚀 Server running on http://localhost:${PORT}`);
    } catch (error) {
        logger.error('❌ Server startup error:', error);
        process.exit(1);
    }
});

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down gracefully');
    deviceSyncService.stop();
    httpServer.close(() => {
        sequelize.close();
        process.exit(0);
    });
});