// src/config/database.js
const { Sequelize } = require('sequelize');
const logger = require('../utils/logger');

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    logger.error('❌ DATABASE_URL not set in .env file');
    process.exit(1);
}

const sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: false
        },
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000
    },
    logging: (msg) => logger.debug(msg),
    pool: {
    max: 10,
    min: 0,
    acquire: 120000,
    idle: 30000,
    evict: 10000
},

    retry: {
        max: 5,
        match: [
            /SequelizeConnectionError/,
            /SequelizeConnectionAcquireTimeoutError/,
            /ECONNRESET/,
            /ETIMEDOUT/
        ]
    }
});

module.exports = sequelize;