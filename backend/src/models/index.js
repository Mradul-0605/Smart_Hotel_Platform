// src/models/index.js
const sequelize = require('../config/database');
const { DataTypes } = require('sequelize');

const Hotel = require('./Hotel')(sequelize, DataTypes);
const Floor = require('./Floor')(sequelize, DataTypes);
const Room = require('./Room')(sequelize, DataTypes);
const Section = require('./Section')(sequelize, DataTypes);
const Device = require('./Device')(sequelize, DataTypes);
const Guest = require('./Guest')(sequelize, DataTypes);
const ActiveStay = require('./ActiveStay')(sequelize, DataTypes);
const GuestHistory = require('./GuestHistory')(sequelize, DataTypes);
const Experience = require('./Experience')(sequelize, DataTypes);
const ExperienceAction = require('./ExperienceAction')(sequelize, DataTypes);
const RoomExperience = require('./RoomExperience')(sequelize, DataTypes);
const Admin = require('./Admin')(sequelize, DataTypes);
const Provider = require('./Provider')(sequelize, DataTypes);
const ProviderCredential = require('./ProviderCredential')(sequelize, DataTypes);
const CommandQueue = require('./CommandQueue')(sequelize, DataTypes);
const AuditLog = require('./AuditLog')(sequelize, DataTypes);
const Notification = require('./Notification')(sequelize, DataTypes);

// Associations
Hotel.hasMany(Floor, { foreignKey: 'hotel_id', onDelete: 'CASCADE' });
Floor.belongsTo(Hotel, { foreignKey: 'hotel_id' });

Floor.hasMany(Room, { foreignKey: 'floor_id', onDelete: 'CASCADE' });
Room.belongsTo(Floor, { foreignKey: 'floor_id' });

Room.hasMany(Section, { foreignKey: 'room_id', onDelete: 'CASCADE' });
Section.belongsTo(Room, { foreignKey: 'room_id' });

Room.hasMany(Device, { foreignKey: 'room_id', onDelete: 'CASCADE' });
Device.belongsTo(Room, { foreignKey: 'room_id' });

Section.hasMany(Device, { foreignKey: 'section_id', onDelete: 'CASCADE' });
Device.belongsTo(Section, { foreignKey: 'section_id' });

Provider.hasMany(Device, { foreignKey: 'provider_id', as: 'devices' });
Device.belongsTo(Provider, { foreignKey: 'provider_id', as: 'provider' });

Provider.hasOne(ProviderCredential, { foreignKey: 'provider_id', onDelete: 'CASCADE' });
ProviderCredential.belongsTo(Provider, { foreignKey: 'provider_id' });

Experience.hasMany(ExperienceAction, { foreignKey: 'experience_id', onDelete: 'CASCADE' });
ExperienceAction.belongsTo(Experience, { foreignKey: 'experience_id' });

Room.belongsToMany(Experience, { through: RoomExperience, foreignKey: 'room_id' });
Experience.belongsToMany(Room, { through: RoomExperience, foreignKey: 'experience_id' });

Guest.hasMany(ActiveStay, { foreignKey: 'guest_id', onDelete: 'CASCADE' });
ActiveStay.belongsTo(Guest, { foreignKey: 'guest_id' });

Room.hasMany(ActiveStay, { foreignKey: 'room_id', onDelete: 'CASCADE' });
ActiveStay.belongsTo(Room, { foreignKey: 'room_id' });

Guest.hasMany(GuestHistory, { foreignKey: 'guest_id', onDelete: 'CASCADE' });
GuestHistory.belongsTo(Guest, { foreignKey: 'guest_id' });

Room.hasMany(GuestHistory, { foreignKey: 'room_id', onDelete: 'CASCADE' });
GuestHistory.belongsTo(Room, { foreignKey: 'room_id' });

Device.hasMany(CommandQueue, { foreignKey: 'device_id', onDelete: 'CASCADE' });
CommandQueue.belongsTo(Device, { foreignKey: 'device_id' });

Notification.belongsTo(Room, { foreignKey: 'room_id' });
Notification.belongsTo(Guest, { foreignKey: 'guest_id' });
Room.hasMany(Notification, { foreignKey: 'room_id', onDelete: 'CASCADE' });
Guest.hasMany(Notification, { foreignKey: 'guest_id', onDelete: 'CASCADE' });

module.exports = {
    sequelize,
    Hotel,
    Floor,
    Room,
    Section,
    Device,
    Guest,
    ActiveStay,
    GuestHistory,
    Experience,
    ExperienceAction,
    RoomExperience,
    Admin,
    Provider,
    ProviderCredential,
    CommandQueue,
    AuditLog,
    Notification
};