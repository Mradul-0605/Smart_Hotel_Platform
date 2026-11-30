// src/models/Hotel.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Hotel', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        address: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        contact_number: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                isEmail: true
            }
        },
        timezone: {
            type: DataTypes.STRING(50),
            defaultValue: 'UTC'
        }
    }, {
        tableName: 'hotels',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};