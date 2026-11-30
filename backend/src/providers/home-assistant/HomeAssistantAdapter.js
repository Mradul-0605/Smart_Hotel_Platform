// src/providers/home-assistant/HomeAssistantAdapter.js
const BaseAdapter = require('../BaseAdapter');
const haService = require('./client');
const logger = require('../../utils/logger');

class HomeAssistantAdapter extends BaseAdapter {
    constructor() {
        super();
        this._initialized = false;
    }

    async initialize(providerId, config) {
        this.providerId = providerId;
        this.config = config;
        
        try {
            process.env.HA_URL = config.url;
            process.env.HA_TOKEN = config.token;
            
            await haService.connect();
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            haService.on('state_changed', this._handleStateChange.bind(this));
            haService.on('connected', this._handleConnected.bind(this));
            
            this._initialized = true;
            logger.info(`✅ Home Assistant adapter initialized for provider ${providerId}`);
            
            return { success: true };
        } catch (error) {
            logger.error(`Home Assistant initialization failed:`, error.message);
            throw error;
        }
    }

    async discoverDevices() {
        if (!this._initialized) {
            throw new Error('Home Assistant adapter not initialized');
        }
        
        try {
            const states = await haService.getStates();
            
            if (!states || states.length === 0) {
                logger.warn('⚠️ No entities found in Home Assistant');
                return [];
            }
            
            logger.info(`📡 Found ${states.length} total entities in Home Assistant`);
            
            const devices = states
                .filter(entity => {
                    if (!entity || !entity.entity_id) return false;
                    const domain = entity.entity_id.split('.')[0];
                    const skipDomains = ['zone', 'person', 'device_tracker', 'group'];
                    if (skipDomains.includes(domain)) return false;
                    return true;
                })
                .map(entity => {
                    const domain = entity.entity_id.split('.')[0];
                    const friendlyName = entity.attributes?.friendly_name || entity.entity_id;
                    const { category, capabilities } = this._getDeviceInfo(entity);
                    
                    return {
                        id: entity.entity_id,
                        name: friendlyName,
                        type: domain,
                        category: category,
                        capabilities: capabilities,
                        provider_data: {
                            domain: domain,
                            attributes: entity.attributes || {}
                        },
                        current_state: {
                            state: entity.state,
                            attributes: entity.attributes || {}
                        }
                    };
                });
            
            logger.info(`✅ Mapped ${devices.length} devices from Home Assistant`);
            return devices;
        } catch (error) {
            logger.error('❌ Error discovering HA devices:', error.message);
            return [];
        }
    }

    async controlDevice(providerDeviceId, command) {
        if (!this._initialized) {
            throw new Error('Home Assistant adapter not initialized');
        }
        
        const [domain] = providerDeviceId.split('.');
        
        try {
            let result;
            switch(command.action) {
                case 'turn_on':
                    result = await haService.turnOn(providerDeviceId);
                    break;
                case 'turn_off':
                    result = await haService.turnOff(providerDeviceId);
                    break;
                case 'set_brightness':
                    result = await haService.setBrightness(providerDeviceId, command.value);
                    break;
                case 'set_color_temperature':
                    result = await haService.setColorTemperature(providerDeviceId, command.value);
                    break;
                case 'set_temperature':
                    result = await haService.setTemperature(providerDeviceId, command.value);
                    break;
                default:
                    try {
                        result = await haService.callService(domain, command.action, {
                            entity_id: providerDeviceId,
                            ...command
                        });
                    } catch (e) {
                        logger.warn(`Service ${command.action} failed, trying as state update:`, e.message);
                        result = await haService.callService(domain, 'turn_on', {
                            entity_id: providerDeviceId,
                            ...command
                        });
                    }
            }
            
            const newState = await haService.getEntity(providerDeviceId);
            if (newState) {
                this.emit('state_changed', { entityId: providerDeviceId, state: newState });
            }
            
            return result;
        } catch (error) {
            logger.error(`❌ Control device error: ${error.message}`);
            throw error;
        }
    }

    async getDeviceState(providerDeviceId) {
        if (!this._initialized) {
            throw new Error('Home Assistant adapter not initialized');
        }
        
        try {
            return await haService.getEntity(providerDeviceId);
        } catch (error) {
            logger.error(`Get device state error: ${error.message}`);
            return null;
        }
    }

    async healthCheck() {
        if (!this._initialized) {
            return false;
        }
        
        try {
            return haService.isConnectedToHA();
        } catch (error) {
            return false;
        }
    }

    _getDeviceInfo(entity) {
        const domain = entity.entity_id.split('.')[0];
        const attributes = entity.attributes || {};
        
        const categoryMap = {
            'light': 'light',
            'switch': 'switch',
            'fan': 'fan',
            'cover': 'cover',
            'climate': 'climate',
            'media_player': 'media_player',
            'sensor': 'sensor',
            'binary_sensor': 'sensor',
            'input_boolean': 'switch',
            'input_select': 'select',
            'input_number': 'number',
            'script': 'script',
            'automation': 'automation',
            'scene': 'scene'
        };
        
        const category = categoryMap[domain] || 'switch';
        const capabilities = ['on_off'];
        
        if (domain === 'light' || attributes.brightness !== undefined || attributes.supported_features) {
            if (attributes.supported_features) {
                const features = attributes.supported_features;
                if (features & 1 || features & 2) capabilities.push('brightness');
                if (features & 16) capabilities.push('color');
                if (features & 4 || features & 8) capabilities.push('color_temperature');
            }
            if (attributes.brightness !== undefined) capabilities.push('brightness');
        }
        
        if (domain === 'climate') {
            capabilities.push('temperature', 'mode');
            if (attributes.fan_modes) capabilities.push('fan_mode');
        }
        
        if (domain === 'cover') capabilities.push('position');
        if (domain === 'fan') capabilities.push('speed');
        if (domain === 'media_player') capabilities.push('volume', 'play', 'pause', 'next', 'previous');
        
        if (domain === 'sensor' || domain === 'binary_sensor') {
            capabilities.length = 0;
            capabilities.push('value');
        }
        
        return { category, capabilities };
    }

    _handleStateChange(entityId, newState) {
        this.emit('state_changed', { entityId, state: newState });
    }

    _handleConnected() {
        logger.info(`Home Assistant connected for provider ${this.providerId}`);
    }
}

const EventEmitter = require('events');
Object.setPrototypeOf(HomeAssistantAdapter.prototype, EventEmitter.prototype);

module.exports = HomeAssistantAdapter;