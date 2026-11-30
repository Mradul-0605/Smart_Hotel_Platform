// src/models/Experience.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('Experience', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT
        },
        icon: {
            type: DataTypes.STRING(50)
        },
        display_order: {
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        tableName: 'experiences',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};