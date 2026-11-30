// src/providers/sl-bus/gateway.js
const { getStore } = require('./store');  // ✅ Import getStore
const slbusService = require('./client');
const mqttService = require('./mqtt');
const logger = require('../../utils/logger');

class GatewayService {
    constructor() {
        this._initialized = false;
        this.providerId = null;
    }

    async initialize(providerId) {
        if (this._initialized) return;
        this.providerId = providerId;
        await mqttService.init();
        this._initialized = true;
    }

    // ✅ Get provider-specific store
    getStore() {
        return getStore(this.providerId);
    }

    async login(email, password, targetUuid = null) {
        try {
            // ✅ Clear only this provider's store
            this.getStore().clear();
            
            const result = await slbusService.login(email, password, targetUuid, this.providerId);
            
            if (!result.success) {
                return result;
            }

            const gateway = this.getStore().getGateway();
            if (gateway.custid && gateway.uuid) {
                mqttService.subscribe(gateway.custid, gateway.uuid, this.providerId);
            }

            this.getStore().setGatewayConnected(true);
            
            return result;
        } catch (error) {
            logger.error('Gateway login error:', error);
            this.getStore().setGatewayConnected(false);
            return { success: false, error: error.message };
        }
    }

    async scanDALIBus() {
        try {
            const client = slbusService.getClient(this.providerId);
            if (!client) {
                throw new Error('Not logged in');
            }

            logger.info('🔍 Scanning DALI bus for nodes...');
            const devices = await client.scanDALINodes();
            
            if (devices && devices.length > 0) {
                this.getStore().setDevices(devices);
                logger.info(`✅ DALI scan complete: ${devices.length} nodes found`);
            } else {
                logger.info('ℹ️ No nodes found on DALI bus');
            }
            
            return devices || [];
        } catch (error) {
            logger.error('DALI scan failed:', error.message);
            return [];
        }
    }

    getDevices() {
        return this.getStore().getDevices();
    }

    getDevice(node, groupId) {
        return this.getStore().getDevice(node, groupId);
    }

    getStatus() {
        return this.getStore().getStatus();
    }

    async controlDevice(node, groupId, action, value) {
        try {
            const device = this.getStore().getDevice(node, groupId);
            if (!device) {
                throw new Error(`Device ${node} in group ${groupId} not found`);
            }

            let updates = {};
            let commandPromise = null;

            switch (action) {
                case 'power':
                    updates.power = value;
                    commandPromise = value 
                        ? slbusService.turnOn(node, this.providerId)
                        : slbusService.turnOff(node, this.providerId);
                    break;
                case 'brightness':
                    updates.brightness = value;
                    commandPromise = slbusService.setBrightness(node, value, this.providerId);
                    break;
                case 'temperature':
                    updates.temperature = value;
                    commandPromise = slbusService.setTemperature(node, value, this.providerId);
                    break;
                default:
                    throw new Error(`Unknown action: ${action}`);
            }

            this.getStore().updateDevice(node, groupId, updates);

            const result = await commandPromise;
            
            return { success: true, data: result };
        } catch (error) {
            logger.error('Device control error:', error);
            return { success: false, error: error.message };
        }
    }

    async logout() {
        this.getStore().clear();
        mqttService.disconnect();
    }
}

module.exports = new GatewayService();