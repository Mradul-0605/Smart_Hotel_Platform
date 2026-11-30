// src/providers/sl-bus/store.js
const EventEmitter = require('events');

class DeviceStore extends EventEmitter {
    constructor(providerId = null) {
        super();
        this.providerId = providerId;
        this._state = {
            gateway: {
                connected: false,
                mqttConnected: false,
                uuid: null,
                custid: null,
                gatewayName: null,
                accessToken: null,
                lastSeen: null
            },
            devices: [],
            groups: [],
            scenes: [],
            sensors: []
        };
    }

    setGatewayConnected(connected) {
        this._state.gateway.connected = connected;
        this._state.gateway.lastSeen = connected ? Date.now() : this._state.gateway.lastSeen;
        this.emit('gateway_updated', this._state.gateway);
    }

    setGateway(data) {
        this._state.gateway = {
            ...this._state.gateway,
            ...data,
            lastSeen: Date.now()
        };
        this.emit('gateway_updated', this._state.gateway);
    }

    getGateway() {
        return this._state.gateway;
    }

    setMQTTConnected(connected) {
        this._state.gateway.mqttConnected = connected;
        this.emit('gateway_updated', this._state.gateway);
    }

    // Lightweight heartbeat update - called once per inbound MQTT message
    // (not per-node) so we don't spam listeners with redundant gateway
    // updates while still keeping "lastSeen" accurate for connection
    // monitoring / timeout handling.
    touchHeartbeat() {
        this._state.gateway.lastSeen = Date.now();
        this.emit('gateway_updated', this._state.gateway);
    }

    setDevices(devices) {
        this._state.devices = devices.map(device => ({
            ...device,
            lastUpdate: Date.now(),
            online: true
        }));
        this.emit('devices_updated', this._state.devices);
    }

    getDevices() {
        return this._state.devices;
    }

    getDevice(node, groupId) {
        if (groupId) {
            return this._state.devices.find(d => d.node === node && d.groupId === groupId);
        }
        return this._state.devices.find(d => d.node === node);
    }

    getDevicesByGroup(groupId) {
        return this._state.devices.filter(d => d.groupId === groupId);
    }

    updateDevice(node, groupId, updates) {
        const index = this._state.devices.findIndex(d => d.node === node && d.groupId === groupId);
        if (index === -1) return null;

        this._state.devices[index] = {
            ...this._state.devices[index],
            ...updates,
            lastUpdate: Date.now()
        };

        this.emit('devices_updated', this._state.devices);
        this.emit('device_updated', this._state.devices[index]);
        return this._state.devices[index];
    }

    // Returns a shallow copy of the device's current fields so a caller
    // (GatewayService) can restore them if a command fails after an
    // optimistic update was already applied. Without this, a failed
    // command could leave the Store (and therefore the DB/UI) showing a
    // state the physical device never actually reached.
    snapshotDevice(node, groupId) {
        const device = this._state.devices.find(d => d.node === node && d.groupId === groupId);
        return device ? { ...device } : null;
    }

    restoreDevice(node, groupId, snapshot) {
        if (!snapshot) return null;
        const index = this._state.devices.findIndex(d => d.node === node && d.groupId === groupId);
        if (index === -1) return null;

        this._state.devices[index] = { ...snapshot, lastUpdate: Date.now() };
        this.emit('devices_updated', this._state.devices);
        this.emit('device_updated', this._state.devices[index]);
        return this._state.devices[index];
    }

    updateAllDeviceInstances(node, updates) {
        let updated = false;
        this._state.devices = this._state.devices.map(device => {
            if (device.node === node) {
                updated = true;
                return { ...device, ...updates, lastUpdate: Date.now() };
            }
            return device;
        });
        
        if (updated) {
            this.emit('devices_updated', this._state.devices);
        }
        return updated;
    }

    // Applies a decoded MQTT device-status update.
    //   node     - logical DALI node id (already decoded from the wire address)
    //   groupId  - island/group the update belongs to. May be null if the
    //              gateway payload doesn't carry group info, in which case
    //              we fall back to matching by node across all groups
    //              (matches legacy behaviour, kept for compatibility).
    //   kind     - 'brightness' | 'status'
    //   value    - for 'brightness': already-converted 0-100 percent
    //              for 'status': boolean power state
    updateDeviceFromMQTT(node, groupId, kind, value) {

        console.log("==================================");
        console.log("MQTT wants node =", node);

        console.table(
            this._state.devices.map(d => ({
                name: d.name,
                node: d.node,
                groupId: d.groupId,
                provider: d.provider_device_id
            }))
        );
        let updated = false;
        const matches = (d) =>
            (d.mqttNode === node || d.node === node) &&
            (groupId == null || d.groupId === groupId);

        this._state.devices = this._state.devices.map(device => {
            if (!matches(device)) return device;

            updated = true;
            const next = { ...device, online: true, lastUpdate: Date.now() };

            if (kind === 'brightness') {
                const pct = Math.max(0, Math.min(100, Number(value) || 0));
                next.brightness = pct;
                // A brightness report of 0 means the light is off; anything
                // above 0 means it's on. Devices without brightness support
                // never receive 'brightness' kind updates (see mqtt.js).
                next.power = pct > 0;
            } else if (kind === 'status') {
                next.power = !!value;
            }

            return next;
        });

        if (updated) {

            console.log("MQTT UPDATED DEVICE");

            this.emit('devices_updated', this._state.devices);

            const updatedDevice = this._state.devices.find(matches);

            console.log(updatedDevice);

            if (updatedDevice)
                this.emit('device_updated', updatedDevice);
        }
        return updated;
    }

    setGroups(groups) {
        this._state.groups = groups;
        this.emit('groups_updated', this._state.groups);
    }

    getGroups() {
        return this._state.groups;
    }

    setScenes(scenes) {
        this._state.scenes = scenes;
        this.emit('scenes_updated', this._state.scenes);
    }

    getScenes() {
        return this._state.scenes;
    }

    setSensors(sensors) {
        this._state.sensors = sensors;
        this.emit('sensors_updated', this._state.sensors);
    }

    getSensors() {
        return this._state.sensors;
    }

    getStatus() {
        const gateway = this._state.gateway;
        return {
            connected: gateway.connected,
            mqttConnected: gateway.mqttConnected,
            uuid: gateway.uuid,
            custid: gateway.custid,
            gatewayName: gateway.gatewayName,
            deviceCount: this._state.devices.length,
            groupCount: this._state.groups.length,
            sceneCount: this._state.scenes.length,
            sensorCount: this._state.sensors.length,
            lastSeen: gateway.lastSeen
        };
    }

    clear() {
        this._state = {
            gateway: {
                connected: false,
                mqttConnected: false,
                uuid: null,
                custid: null,
                gatewayName: null,
                accessToken: null,
                lastSeen: null
            },
            devices: [],
            groups: [],
            scenes: [],
            sensors: []
        };
        this.emit('state_cleared', null);
    }
}

// ============================================
// ✅ STORE INSTANCES BY PROVIDER ID
// ============================================

const storeInstances = new Map();

/**
 * Get or create a DeviceStore instance for a specific provider
 * @param {number} providerId - The provider ID
 * @returns {DeviceStore} - The store instance for this provider
 */
const getStore = (providerId) => {
    if (!providerId) {
        console.warn('⚠️ getStore called without providerId, using default store');
        return getDefaultStore();
    }
    
    if (!storeInstances.has(providerId)) {
        storeInstances.set(providerId, new DeviceStore(providerId));
        console.log(`📦 Created new DeviceStore for provider ${providerId}`);
    }
    return storeInstances.get(providerId);
};

/**
 * Get or create the default store (for backward compatibility)
 */
let defaultStoreInstance = null;
const getDefaultStore = () => {
    if (!defaultStoreInstance) {
        defaultStoreInstance = new DeviceStore('default');
        console.warn('⚠️ Using default DeviceStore. This is deprecated. Use getStore(providerId) instead.');
    }
    return defaultStoreInstance;
};

/**
 * Clear all store instances (useful for testing)
 */
const clearAllStores = () => {
    storeInstances.clear();
    defaultStoreInstance = null;
    console.log('🧹 All store instances cleared');
};

/**
 * Get a store by UUID (for MQTT message routing)
 */
const getStoreByUuid = (uuid) => {
    for (const [providerId, store] of storeInstances) {
        const gateway = store.getGateway();
        if (gateway.uuid === uuid) {
            return store;
        }
    }
    return null;
};

// ✅ Export the class and functions
module.exports = {
    DeviceStore,
    getStore,
    getDefaultStore,
    clearAllStores,
    getStoreByUuid,
    // ⚠️ Deprecated - kept for backward compatibility
    get defaultStore() {
        return getDefaultStore();
    }
};