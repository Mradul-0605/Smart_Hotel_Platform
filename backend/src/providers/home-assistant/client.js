// src/providers/home-assistant/client.js
const WebSocket = require('ws');
const axios = require('axios');
const EventEmitter = require('events');
const logger = require('../../utils/logger');

class HomeAssistantService extends EventEmitter {
    constructor() {
        super();
        this.ws = null;
        this.isConnected = false;
        this._isFullyConnected = false;
        this.entities = new Map();
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 10;
        this.reconnectDelay = 3000;
        
        const baseUrl = process.env.HA_URL ? process.env.HA_URL.replace(/\/+$/, '') : '';
        this.baseUrl = baseUrl;
        this.apiUrl = baseUrl + '/api';
        this.wsUrl = baseUrl.replace('http', 'ws') + '/api/websocket';
        this.token = process.env.HA_TOKEN;
        this.subscriptionId = null;
    }

    async connect() {
        if (!this.baseUrl || !this.token) {
            logger.warn('⚠️ Home Assistant credentials not configured');
            this.isConnected = false;
            this._isFullyConnected = false;
            return;
        }

        try {
            await this.testConnection();
            
            this.ws = new WebSocket(this.wsUrl);

            this.ws.on('open', () => {
                logger.info('🔌 Home Assistant WebSocket connected');
                const authMessage = {
                    type: 'auth',
                    access_token: this.token
                };
                this.ws.send(JSON.stringify(authMessage));
            });

            this.ws.on('message', async (data) => {
                try {
                    const message = JSON.parse(data);
                    await this.handleMessage(message);
                } catch (error) {
                    logger.error('Error parsing WebSocket message:', error);
                }
            });

            this.ws.on('close', () => {
                logger.warn('🔌 Home Assistant WebSocket closed');
                this.isConnected = false;
                this._isFullyConnected = false;
                this.reconnect();
            });

            this.ws.on('error', (error) => {
                logger.error('❌ Home Assistant WebSocket error:', error.message);
                this.isConnected = false;
                this._isFullyConnected = false;
            });

        } catch (error) {
            logger.error('❌ Failed to connect to Home Assistant:', error.message);
            this.isConnected = false;
            this._isFullyConnected = false;
        }
    }

    async handleMessage(message) {
        switch (message.type) {
            case 'auth_required':
                break;
            case 'auth_ok':
                this.isConnected = true;
                this._isFullyConnected = true;
                this.reconnectAttempts = 0;
                logger.info('✅ Home Assistant authentication successful');
                this.emit('connected');
                await this.subscribeToStates();
                break;
            case 'auth_invalid':
                logger.error('❌ Home Assistant authentication failed');
                this.isConnected = false;
                this._isFullyConnected = false;
                break;
            case 'result':
                if (message.id === this.subscriptionId) {
                    logger.info('📡 Subscribed to Home Assistant state changes');
                }
                break;
            case 'event':
                if (message.event?.event_type === 'state_changed') {
                    const entityId = message.event.data.entity_id;
                    const newState = message.event.data.new_state;
                    this.entities.set(entityId, newState);
                    this.emit('state_changed', entityId, newState);
                }
                break;
            case 'pong':
                break;
            default:
                logger.debug('Unhandled WebSocket message:', message.type);
        }
    }

    async subscribeToStates() {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
        
        const subscribeMessage = {
            id: Date.now(),
            type: 'subscribe_events',
            event_type: 'state_changed'
        };
        this.ws.send(JSON.stringify(subscribeMessage));
        this.subscriptionId = subscribeMessage.id;
    }

    async testConnection() {
        try {
            const url = `${this.apiUrl}/states`;
            logger.info(`📡 Testing HA connection: ${url}`);
            
            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            
            logger.info(`✅ Home Assistant REST API connected (${response.data?.length || 0} entities)`);
            return response.data;
        } catch (error) {
            if (error.response) {
                logger.error(`❌ HA API error: ${error.response.status} - ${error.response.statusText}`);
                logger.error(`   URL: ${error.config?.url}`);
                logger.error(`   Response:`, error.response.data);
            } else {
                logger.error(`❌ HA connection error: ${error.message}`);
            }
            throw error;
        }
    }

    async getStates() {
        try {
            const url = `${this.apiUrl}/states`;
            logger.debug(`📡 Getting states from: ${url}`);
            
            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            
            if (response.data && Array.isArray(response.data)) {
                response.data.forEach(state => {
                    this.entities.set(state.entity_id, state);
                });
                return response.data;
            }
            return [];
        } catch (error) {
            if (error.response) {
                logger.error(`❌ Get states error: ${error.response.status} - ${error.response.statusText}`);
                logger.error(`   URL: ${error.config?.url}`);
                logger.error(`   Response:`, error.response.data);
            } else {
                logger.error(`❌ Get states error: ${error.message}`);
            }
            return [];
        }
    }

    async getEntity(entityId) {
        if (this.entities.has(entityId)) {
            return this.entities.get(entityId);
        }
        try {
            const url = `${this.apiUrl}/states/${entityId}`;
            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                timeout: 5000
            });
            this.entities.set(entityId, response.data);
            return response.data;
        } catch (error) {
            logger.error(`Error getting entity ${entityId}:`, error.message);
            return null;
        }
    }

    async callService(domain, service, serviceData = {}) {
        if (!this._isFullyConnected || !this.isConnected) {
            logger.warn('⚠️ HA not fully connected, simulating service call');
            return { success: true, simulated: true, message: 'Simulated (HA not connected)' };
        }
        
        try {
            const url = `${this.apiUrl}/services/${domain}/${service}`;
            logger.info(`📤 Calling HA: ${domain}.${service}`, serviceData);
            
            const response = await axios.post(url, serviceData, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            
            logger.info(`✅ HA service called successfully: ${domain}.${service}`);
            return response.data;
        } catch (error) {
            if (error.response) {
                logger.error(`❌ HA service error: ${error.response.status} - ${error.response.statusText}`);
                logger.error(`   Response:`, error.response.data);
            } else {
                logger.error(`❌ HA service error: ${error.message}`);
            }
            throw error;
        }
    }

    async turnOn(entityId) {
        const [domain] = entityId.split('.');
        return this.callService(domain, 'turn_on', { entity_id: entityId });
    }

    async turnOff(entityId) {
        const [domain] = entityId.split('.');
        return this.callService(domain, 'turn_off', { entity_id: entityId });
    }

    async setBrightness(entityId, brightness) {
        const [domain] = entityId.split('.');
        return this.callService(domain, 'turn_on', {
            entity_id: entityId,
            brightness: Math.round(brightness * 2.55)
        });
    }

    async setColorTemperature(entityId, kelvin) {
        const [domain] = entityId.split('.');
        return this.callService(domain, 'turn_on', {
            entity_id: entityId,
            color_temp: kelvin
        });
    }

    async setTemperature(entityId, temperature) {
        return this.callService('climate', 'set_temperature', {
            entity_id: entityId,
            temperature: temperature
        });
    }

    isConnectedToHA() {
        return this.isConnected && this._isFullyConnected;
    }

    reconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            logger.error('Max reconnect attempts reached for Home Assistant');
            return;
        }

        this.reconnectAttempts++;
        const delay = this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1);
        
        logger.info(`Reconnecting to Home Assistant in ${delay}ms (attempt ${this.reconnectAttempts})`);
        
        setTimeout(() => {
            this.connect();
        }, delay);
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.isConnected = false;
            this._isFullyConnected = false;
        }
    }
}

module.exports = new HomeAssistantService();