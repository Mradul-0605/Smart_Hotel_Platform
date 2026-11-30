// src/models/GuestHistory.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('GuestHistory', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        guest_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        check_in: {
            type: DataTypes.DATE,
            allowNull: false
        },
        check_out: {
            type: DataTypes.DATE,
            allowNull: false
        },
        booking_reference: {
            type: DataTypes.STRING(50)
        }
    }, {
        tableName: 'guest_history',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
};