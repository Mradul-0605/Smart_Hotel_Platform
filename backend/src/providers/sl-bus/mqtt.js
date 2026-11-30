// src/providers/sl-bus/mqtt.js
const mqtt = require('mqtt');
const { getStore, getStoreByUuid } = require('./store');  // ✅ Import getStore functions
const slbusService = require('./client');
const logger = require('../../utils/logger');

class MQTTService {
    constructor() {
        this.client = null;
        this.connected = false;
        this.brokerUrl = null;
        this._subscriptions = new Map();  // ✅ Store subscriptions by providerId
    }

    async init(brokerUrl) {
        this.brokerUrl = brokerUrl || process.env.MQTT_BROKER || 'mqtt://mqtt.slbus.in:1883';
        
        return new Promise((resolve) => {
            logger.info('🔌 Connecting to MQTT:', this.brokerUrl);
            
            this.client = mqtt.connect(this.brokerUrl, {
                connectTimeout: 10000,
                reconnectPeriod: 5000,
                keepalive: 60
            });

            this.client.on('connect', () => {
                logger.info('✅ MQTT Connected');
                this.connected = true;

                // ✅ Re-subscribe to all providers
                for (const [providerId, sub] of this._subscriptions) {
                    this._doSubscribe(sub.custid, sub.uuid, providerId);
                }
                resolve(true);
            });

            this.client.on('error', (error) => {
                logger.error('❌ MQTT Error:', error.message);
                this.connected = false;
                resolve(false);
            });

            this.client.on('offline', () => {
                this.connected = false;
            });

            this.client.on('reconnect', () => {
                logger.info('🔄 MQTT Reconnecting...');
            });

            this.client.on('close', () => {
                this.connected = false;
            });

            this.client.on('message', (topic, message) => {
                this._handleMessage(topic, message);
            });

            setTimeout(() => resolve(true), 3000);
        });
    }

    subscribe(custid, uuid, providerId) {
        if (!custid || !uuid || !providerId) {
            logger.error('❌ Invalid custid, uuid, or providerId for MQTT subscription');
            logger.error(`   custid: ${custid}`);
            logger.error(`   uuid: ${uuid}`);
            logger.error(`   providerId: ${providerId}`);
            return false;
        }

        logger.info(`📡 Subscribing with custid: ${custid}, uuid: ${uuid}, providerId: ${providerId}`);
        
        // ✅ Store subscription
        this._subscriptions.set(providerId, { custid, uuid });

        if (!this.client || !this.connected) {
            logger.info('⏳ MQTT not ready, will subscribe when connected');
            return false;
        }

        return this._doSubscribe(custid, uuid, providerId);
    }

    _doSubscribe(custid, uuid, providerId) {
        // ✅ Use the actual custid and uuid passed in
        const topic = `slbus/all/${custid}/${uuid}/devsts`;
        
        logger.info(`📡 Subscribing to MQTT topic: ${topic} for provider ${providerId}`);
        logger.info(`   custid: ${custid}`);
        logger.info(`   uuid: ${uuid}`);

        this.client.subscribe(topic, (err) => {
            if (err) {
                logger.error("❌ Subscribe error:", err.message);
            } else {
                logger.info("✅ Subscribed successfully to:", topic);
            }
        });

        return true;
    }

    _decodeAddress(address) {
        const addr = Number(address);
        if (!Number.isFinite(addr)) return null;

        // ✅ Fix: Proper DALI address decoding
        // Even address = node * 2 (brightness)
        // Odd address = (node * 2) + 1 (status)
        if (addr % 2 === 0) {
            // Even: brightness/level
            return {
                node: addr / 2,
                kind: "brightness"
            };
        } else {
            // Odd: on/off status
            return {
                node: (addr - 1) / 2,
                kind: "status"
            };
        }
    }

    _handleMessage(topic, message) {
        let payload;
        try {
            payload = JSON.parse(message.toString());
        } catch (err) {
            logger.error('❌ MQTT malformed JSON payload:', err.message);
            return;
        }

        try {
            if (!payload || !payload.devsts || !Array.isArray(payload.devsts.islands)) {
                return;
            }

            // ✅ Extract UUID from topic to find which provider
            // Topic format: slbus/all/{custid}/{uuid}/devsts
            const parts = topic.split('/');
            let uuid = null;
            if (parts.length >= 4) {
                uuid = parts[3];
            }

            // ✅ Find the correct store for this UUID
            let store = null;
            let providerId = null;
            
            if (uuid) {
                // Try to find by UUID
                for (const [pid, sub] of this._subscriptions) {
                    if (sub.uuid === uuid) {
                        providerId = pid;
                        store = getStore(pid);
                        break;
                    }
                }
            }

            // If not found by UUID, try by providerId from subscription
            if (!store && this._subscriptions.size === 1) {
                const [pid] = this._subscriptions.keys();
                providerId = pid;
                store = getStore(pid);
            }

            if (!store) {
                logger.debug(`No store found for UUID ${uuid}, ignoring MQTT message`);
                return;
            }

            const islands = payload.devsts.islands;
            let anyUpdate = false;

            islands.forEach(island => {
                if (!island || !Array.isArray(island.nodes)) return;

                const groupId = island.groupId ?? island.gid ?? island.id ?? null;

                island.nodes.forEach(node => {
                    try {
                        const address = node.ad;
                        const value = node.vl;

                        if (address === undefined || value === undefined) return;

                        const decoded = this._decodeAddress(address);
                        if (!decoded) return;

                        const normalizedValue = decoded.kind === 'brightness'
                            ? slbusService.dali254ToPercent(value)
                            : !!value;

                        // ✅ Use the correct store
                        const wasUpdated = store.updateDeviceFromMQTT(
                            decoded.node,
                            groupId,
                            decoded.kind,
                            normalizedValue
                        );
                        
                        if (wasUpdated) anyUpdate = true;
                    } catch (nodeErr) {
                        logger.error('❌ MQTT node update error:', nodeErr.message);
                    }
                });
            });

            // ✅ Touch heartbeat on the correct store
            store.touchHeartbeat();

            if (!anyUpdate) {
                logger.debug('MQTT message processed with no matching devices in Store');
            }
        } catch (err) {
            logger.error('❌ MQTT message handling error:', err.message);
        }
    }

    disconnect() {
        if (this.client) {
            this.client.end();
            this.connected = false;
            this._subscriptions.clear();
            logger.info('🔌 MQTT Disconnected');
        }
    }
}

const mqttService = new MQTTService();
module.exports = mqttService;