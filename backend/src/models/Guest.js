// src/models/Guest.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Guest', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: true,
            unique: false
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false
        }
    }, {
        tableName: 'guests',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};