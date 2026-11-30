// src/models/Provider.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Provider', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        uuid: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: 'SL Bus gateway UUID'
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        status: {
            type: DataTypes.STRING(20),
            defaultValue: 'disconnected'
        },
        last_health_check: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'providers',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};