// src/models/Room.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Room', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        floor_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        room_number: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        room_type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        capacity: {
            type: DataTypes.INTEGER,
            defaultValue: 2
        },
        description: {
            type: DataTypes.TEXT
        },
        status: {
            type: DataTypes.STRING(20),
            defaultValue: 'available'
        }
    }, {
        tableName: 'rooms',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};