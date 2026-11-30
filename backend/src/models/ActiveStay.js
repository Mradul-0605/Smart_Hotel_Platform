// src/models/ActiveStay.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('ActiveStay', {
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
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        preferences: {
            type: DataTypes.JSON,
            defaultValue: {}
        },
        overdue_notified_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        // ✅ NEW: Track if guest was notified
        guest_notified_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        // ✅ NEW: Mark as overdue (without auto-checkout)
        is_overdue: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        // ✅ NEW: Manual checkout time (when receptionist checks out)
        checked_out_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'active_stays',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};