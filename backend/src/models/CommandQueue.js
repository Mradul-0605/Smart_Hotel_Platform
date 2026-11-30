// src/models/CommandQueue.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('CommandQueue', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        device_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        command: {
            type: DataTypes.JSON,
            allowNull: false
        },
        status: {
            type: DataTypes.STRING(20),
            defaultValue: 'pending'
        },
        retry_count: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        max_retries: {
            type: DataTypes.INTEGER,
            defaultValue: 3
        },
        error: {
            type: DataTypes.TEXT
        },
        scheduled_for: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        executed_at: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'command_queue',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};