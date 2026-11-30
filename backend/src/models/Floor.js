// src/models/Floor.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Floor', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        hotel_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        floor_number: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(50)
        }
    }, {
        tableName: 'floors',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};