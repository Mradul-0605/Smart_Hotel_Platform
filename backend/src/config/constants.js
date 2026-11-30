// src/config/constants.js
module.exports = {
    PROVIDER_TYPES: {
        SL_BUS: 'sl_bus',
        HOME_ASSISTANT: 'home_assistant'
    },
    
    DEVICE_CATEGORIES: {
        LIGHT: 'light',
        SWITCH: 'switch',
        FAN: 'fan',
        COVER: 'cover',
        CLIMATE: 'climate',
        OUTLET: 'outlet',
        MEDIA_PLAYER: 'media_player',
        SENSOR: 'sensor'
    },
    
    ROOM_STATUS: {
        AVAILABLE: 'available',
        OCCUPIED: 'occupied',
        MAINTENANCE: 'maintenance',
        CLEANING: 'cleaning'
    },
    
    STAY_STATUS: {
        ACTIVE: 'active',
        CHECKED_OUT: 'checked_out'
    },
    
    COMMAND_STATUS: {
        PENDING: 'pending',
        PROCESSING: 'processing',
        COMPLETED: 'completed',
        FAILED: 'failed'
    },
    
    NOTIFICATION_TYPES: {
        RECEPTION: 'reception',
        MAINTENANCE: 'maintenance',
        HOUSEKEEPING: 'housekeeping'
    },
    
    MASTER_ACTIONS: {
        ALL_LIGHTS_ON: 'all_lights_on',
        ALL_LIGHTS_OFF: 'all_lights_off',
        SET_BRIGHTNESS: 'set_brightness',
        SET_COLOR_TEMPERATURE: 'set_color_temperature',
        ALL_FANS_ON: 'all_fans_on',
        ALL_FANS_OFF: 'all_fans_off',
        SET_FAN_SPEED: 'set_fan_speed',
        ALL_AC_ON: 'all_ac_on',
        ALL_AC_OFF: 'all_ac_off',
        SET_TEMPERATURE: 'set_temperature',
        SET_AC_MODE: 'set_ac_mode',
        ALL_CURTAINS_OPEN: 'all_curtains_open',
        ALL_CURTAINS_CLOSE: 'all_curtains_close',
        SET_CURTAIN_POSITION: 'set_curtain_position',
        ALL_TV_ON: 'all_tv_on',
        ALL_TV_OFF: 'all_tv_off',
        SET_VOLUME: 'set_volume',
        ALL_ON: 'all_on',
        ALL_OFF: 'all_off'
    }
};