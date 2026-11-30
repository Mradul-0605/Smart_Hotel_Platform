// src/models/Device.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Device', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        section_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        provider_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        provider_device_id: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        category: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        icon: {
            type: DataTypes.STRING(50)
        },
        display_order: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        is_visible: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        capabilities: {
            type: DataTypes.JSON,
            defaultValue: ['on_off']
        },
        provider_data: {
            type: DataTypes.JSON,
            defaultValue: {}
        },
        current_state: {
            type: DataTypes.JSON,
            defaultValue: {}
        },
        last_sync: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'devices',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};