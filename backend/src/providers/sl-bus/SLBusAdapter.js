// src/providers/sl-bus/SLBusAdapter.js
const BaseAdapter = require('../BaseAdapter');
const slbusService = require('./client');
const { getStore } = require('./store');  // ✅ Use getStore instead of singleton
const logger = require('../../utils/logger');
const mqttService = require("./mqtt");

class SLBusAdapter extends BaseAdapter {
    constructor() {
        super();
        this._initialized = false;
        this.providerId = null;
        this._store = null;  // ✅ Store reference
    }

    // ✅ Helper to get the store for this provider
    getStore() {
        if (!this._store) {
            this._store = getStore(this.providerId);
        }
        return this._store;
    }

    async initialize(providerId, config) {
        this.providerId = providerId;
        this.config = config;
        this._store = getStore(providerId);  // ✅ Get provider-specific store
        
        try {
            logger.info(`🔌 SL BUS adapter initializing for provider ${providerId}`);
            
            const email = config.email;
            const password = config.password;
            const targetUuid = config.uuid;
            
            if (!targetUuid) {
                throw new Error('UUID is required for SL Bus provider');
            }
            
            logger.info(`📡 Target UUID: ${targetUuid}`);
            
            // ✅ Pass providerId to login
            const result = await slbusService.login(
                email,
                password,
                targetUuid,
                providerId  // ✅ Pass providerId
            );
            
            if (!result.success) {
                throw new Error(result.error || 'SL BUS connection failed');
            }
            
            this._initialized = true;
            
            console.log("\n==============================");
            console.log("MQTT INIT START");
            console.log("==============================");
            
            await mqttService.init();
            
            console.log("MQTT INIT FINISHED");
            
            // ✅ Use provider-specific store
            const gateway = this.getStore().getGateway();
            
            console.log("Gateway =", gateway);
            
            if (gateway?.custid && gateway?.uuid) {
                console.log("SUBSCRIBING TO MQTT");
                
                // ✅ Pass providerId to subscribe
                mqttService.subscribe(
                    gateway.custid,
                    gateway.uuid,
                    providerId  // ✅ Pass providerId
                );
                
                console.log("SUBSCRIBE CALLED");
            } else {
                console.log("NO GATEWAY DATA FOUND");
            }
            
            logger.info(`✅ SL BUS adapter initialized for provider ${providerId}`);
            
            return { success: true };
        } catch (error) {
            logger.error(`SL BUS initialization failed:`, error.message);
            throw error;
        }
    }

    async discoverDevices() {
        if (!this._initialized) {
            throw new Error('SL BUS adapter not initialized');
        }
        
        try {
            logger.info(`🔍 Discovering devices for SL Bus provider ${this.providerId}`);
            
            // ✅ Get devices from provider-specific store
            const devices = this.getStore().getDevices();
            
            // ✅ LOG: Show what's in the store
            logger.info(`📊 Device store has ${devices?.length || 0} devices`);
            
            if (devices && devices.length > 0) {
                logger.info('📋 First device:', JSON.stringify(devices[0], null, 2));
                logger.info('📋 All devices:', JSON.stringify(devices.map(d => ({
                    node: d.node,
                    name: d.name,
                    type: d.deviceType,
                    groupId: d.groupId
                })), null, 2));
            }
            
            if (!devices || devices.length === 0) {
                logger.warn('⚠️ No devices found in store');
                
                // ✅ Try to refresh by re-logging in
                logger.info('🔄 Attempting to refresh devices...');
                const client = slbusService.getClient(this.providerId);  // ✅ Pass providerId
                if (client) {
                    try {
                        const result = await client.login();
                        if (result.success) {
                            const refreshedDevices = this.getStore().getDevices();
                            logger.info(`📊 After refresh: ${refreshedDevices?.length || 0} devices`);
                            if (refreshedDevices && refreshedDevices.length > 0) {
                                return this._mapDevices(refreshedDevices);
                            }
                        }
                    } catch (refreshError) {
                        logger.error('Refresh failed:', refreshError.message);
                    }
                }
                
                return [];
            }
            
            return this._mapDevices(devices);
            
        } catch (error) {
            logger.error('Error discovering SL BUS devices:', error.message);
            logger.error('Stack:', error.stack);
            return [];
        }
    }

    // ✅ Add this helper method
    _mapDevices(devices) {
        return devices.map(device => ({
            id: `${device.node}_${device.groupId || 'GA'}`,
            name: device.name || `Node ${device.node}`,
            type: device.deviceType || 'switch',
            category: this.mapCategory(device.deviceType || 'switch'),
            capabilities: this._getCapabilities(device),
            provider_data: {
                node: device.node,
                groupId: device.groupId || 'GA',
                groupName: device.groupName || 'Group GA',
                nodeType: device.nodeType,
                hasBrightness: device.hasBrightness || false,
                hasTemperature: device.hasTemperature || false
            },
            current_state: {
                power: device.power || false,
                brightness: device.brightness || 0,
                temperature: device.temperature || 4000
            }
        }));
    }

    /**
     * ✅ FIXED: Control device with proper state
     */
    async controlDevice(providerDeviceId, command) {
        if (!this._initialized) {
            throw new Error('SL BUS adapter not initialized');
        }
        
        try {
            const [node, groupId] = providerDeviceId.split('_');
            const nodeInt = parseInt(node);
            
            const normalized = this._normalizeCommand(command);
            
            logger.info(`🎮 Controlling device ${providerDeviceId}: ${normalized.action} = ${normalized.value}`);
            
            let result;
            let state = {};
            
            switch(normalized.action) {
                case 'power':
                    if (normalized.value === true) {
                        result = await slbusService.turnOn(nodeInt, this.providerId);  // ✅ Pass providerId
                        state = { power: true };
                    } else {
                        result = await slbusService.turnOff(nodeInt, this.providerId);  // ✅ Pass providerId
                        state = { power: false, brightness: 0 };
                    }
                    break;
                    
                case 'brightness':
                    const brightnessPercent = Math.max(0, Math.min(100, normalized.value));
                    state = { 
                        brightness: brightnessPercent,
                        power: brightnessPercent > 0 
                    };
                    result = await slbusService.setBrightness(nodeInt, brightnessPercent, this.providerId);  // ✅ Pass providerId
                    break;
                    
                case 'color_temperature':
                    const kelvin = Math.max(1000, Math.min(10000, normalized.value));
                    state = { temperature: kelvin };
                    result = await slbusService.setTemperature(nodeInt, kelvin, this.providerId);  // ✅ Pass providerId
                    break;
                    
                default:
                    throw new Error(`Unknown action: ${normalized.action}`);
            }
            
            // ✅ SKIP VERIFICATION - Trust the command response
            // Don't queryStatus and queryBrightness again
            
            return { 
                success: true, 
                data: result,
                state: state,  // ✅ Return the state we set
                gatewayResponse: result || {}
            };
            
        } catch (error) {
            logger.error(`Error controlling SL BUS device ${providerDeviceId}:`, error.message);
            throw error;
        }
    }

    _normalizeCommand(command) {
        const { action, value } = command;
        
        switch(action) {
            case 'turn_on':
                return { action: 'power', value: true };
            case 'turn_off':
                return { action: 'power', value: false };
            case 'set_brightness':
                return { action: 'brightness', value: value || 0 };
            case 'brightness':
                return { action: 'brightness', value: value || 0 };
            case 'temperature':
            case 'set_temperature':
            case 'color_temperature':
            case 'set_color_temperature':
                return { action: 'color_temperature', value: value || 4000 };
            case 'power':
                return { action: 'power', value: value };
            default:
                return { action, value };
        }
    }

    async getDeviceState(providerDeviceId) {
        if (!this._initialized) {
            throw new Error('SL BUS adapter not initialized');
        }
        
        try {
            const [node, groupId] = providerDeviceId.split('_');
            const nodeInt = parseInt(node);
            
            // ✅ Get device state from provider-specific store (updated via MQTT)
            const device = this.getStore().getDevice(nodeInt, groupId);
            if (device) {
                return {
                    power: device.power || false,
                    brightness: device.brightness || 0,
                    temperature: device.temperature || 4000
                };
            }
            return null;
        } catch (error) {
            logger.error(`Error getting SL BUS device state:`, error.message);
            return null;
        }
    }

    async healthCheck() {
        if (!this._initialized) {
            return false;
        }
        try {
            // ✅ Fix: Check the gateway status from provider-specific store
            const gateway = this.getStore().getGateway();
            return gateway.connected || false;
        } catch (error) {
            logger.error('Health check error:', error.message);
            return false;
        }
    }

    _getCapabilities(device) {
        const caps = ['on_off'];
        if (device.hasBrightness) caps.push('brightness');
        if (device.hasTemperature) caps.push('color_temperature');
        return caps;
    }

    mapCategory(deviceType) {
        const mapping = {
            'led': 'light',
            'rgb': 'light',
            'white_tunable': 'light',
            'dimmer': 'light',
            'switch': 'switch',
            'fan': 'fan',
            'curtain': 'cover',
            'cover': 'cover',
            'ac': 'climate',
            'climate': 'climate',
            'plug': 'outlet',
            'outlet': 'outlet',
            'controller': 'controller',
            'scheduler': 'scheduler'
        };
        return mapping[deviceType] || 'switch';
    }
}

module.exports = SLBusAdapter;