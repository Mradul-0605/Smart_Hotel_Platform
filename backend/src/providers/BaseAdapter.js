// src/providers/BaseAdapter.js
class BaseAdapter {
    constructor() {
        this.providerId = null;
        this.config = null;
    }

    async initialize(providerId, config) {
        this.providerId = providerId;
        this.config = config;
        throw new Error('initialize() must be implemented by subclass');
    }

    async discoverDevices() {
        throw new Error('discoverDevices() must be implemented by subclass');
    }

    async controlDevice(providerDeviceId, command) {
        throw new Error('controlDevice() must be implemented by subclass');
    }

    async getDeviceState(providerDeviceId) {
        throw new Error('getDeviceState() must be implemented by subclass');
    }

    async healthCheck() {
        throw new Error('healthCheck() must be implemented by subclass');
    }

    mapCategory(deviceType) {
        const mapping = {
            'light': 'light',
            'switch': 'switch',
            'fan': 'fan',
            'cover': 'cover',
            'climate': 'climate',
            'outlet': 'outlet',
            'media_player': 'media_player'
        };
        return mapping[deviceType] || 'switch';
    }
}

module.exports = BaseAdapter;