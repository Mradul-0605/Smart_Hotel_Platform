// src/models/ProviderCredential.js
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('ProviderCredential', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        provider_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true
        },
        encrypted_data: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        iv: {
            type: DataTypes.STRING(32),
            allowNull: false
        },
        auth_tag: {
            type: DataTypes.STRING(32),
            allowNull: false
        }
    }, {
        tableName: 'provider_credentials',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};