// src/models/Notification.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Notification', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        type: {
            type: DataTypes.ENUM('reception', 'maintenance', 'housekeeping','overdue_checkout','guest_overdue_checkout' ),  // ✅ ADD THIS
            allowNull: false
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        guest_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        is_read: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        metadata: {                      // ✅ ADD THIS (for extra data)
            type: DataTypes.JSON,
            allowNull: true
        }
    }, {
        tableName: 'notifications',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
};