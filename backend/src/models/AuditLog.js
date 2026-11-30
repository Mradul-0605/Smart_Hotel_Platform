// src/models/AuditLog.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('AuditLog', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        user_id: {
            type: DataTypes.INTEGER
        },
        user_type: {
            type: DataTypes.STRING(20)
        },
        action: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        details: {
            type: DataTypes.JSON
        },
        ip_address: {
            type: DataTypes.STRING(45)
        },
        user_agent: {
            type: DataTypes.STRING(255)
        },
        status: {
            type: DataTypes.STRING(20),
            defaultValue: 'success'
        }
    }, {
        tableName: 'audit_logs',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
};