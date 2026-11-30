// src/models/ExperienceAction.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('ExperienceAction', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        experience_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        device_category: {
            type: DataTypes.STRING(50)
        },
        action_type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        action_data: {
            type: DataTypes.JSON,
            defaultValue: {}
        },
        delay_ms: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        order_index: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        }
    }, {
        tableName: 'experience_actions',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
};