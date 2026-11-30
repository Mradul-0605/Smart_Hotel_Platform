// src/models/RoomExperience.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('RoomExperience', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        experience_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'room_experiences',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
};