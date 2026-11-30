// src/providers/sl-bus/client.js
const axios = require('axios');
const { getStore } = require('./store');  // ✅ Use getStore instead of singleton
const { encodePkt } = require('./encoder');
const { API, NODE_TYPES } = require('./constants');
const logger = require('../../utils/logger');

// ============================================
// BRIGHTNESS SCALE CONVERSION (0-100 <-> 0-254)
// Frontend, backend controllers, DeviceStore and the database ALWAYS use
// 0-100. Only the DALI wire protocol (packets sent to / received from the
// gateway) uses 0-254. These helpers are the single source of truth for
// that conversion so it never happens (or fails to happen) anywhere else.
// ============================================
function percentToDali254(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    return Math.round((clamped * 254) / 100);
}

function dali254ToPercent(val) {
    const clamped = Math.max(0, Math.min(254, Number(val) || 0));
    return Math.round((clamped * 100) / 254);
}

class SLBusClient {
    constructor(email, password, targetUuid = null, providerId = null) {
        this.email = email;
        this.password = password;
        this.targetUuid = targetUuid;
        this.providerId = providerId;  // ✅ Store providerId
        this.accessToken = null;
        this.uuid = null;
        this.custid = null;
    }

    // ✅ Get provider-specific store
    getStore() {
        return getStore(this.providerId);
    }

    async login() {
        try {
            logger.info(`🔐 Logging in to SL BUS Cloud for provider ${this.providerId}...`);
            
            const response = await axios.post(API.LOGIN, {
                cmd: {
                    login: {
                        user: this.email,
                        password: this.password,
                        devices: 'online'
                    }
                }
            });

            const data = response.data;
            
            if (!data.login || data.login.status !== 'pass') {
                return { success: false, error: 'Login failed' };
            }

            const dnsList = data.login?.data?.dnsListData || [];
            if (dnsList.length === 0) {
                return { success: false, error: 'No online SL BUS gateway found' };
            }

            // Filter by UUID
            const TARGET_UUID = this.targetUuid;

            if (!TARGET_UUID) {
                return { success: false, error: 'No UUID provided for SL Bus gateway' };
            }
            logger.info(`📡 Looking for gateway with UUID: ${TARGET_UUID}`);
            logger.info(`📡 Available gateways: ${dnsList.map(g => `${g.uuid} - ${g.dname}`).join(', ')}`);

            let gateway = dnsList.find(g => g.uuid === TARGET_UUID);

            if (!gateway) {
                logger.error(`❌ Target UUID ${TARGET_UUID} not found!`);
                logger.info(`📡 Available gateways: ${dnsList.map(g => `${g.uuid} - ${g.dname}`).join(', ')}`);
                return { 
                    success: false, 
                    error: `Gateway with UUID ${TARGET_UUID} not found. Please check the UUID.` 
                };
            } else {
                logger.info(`✅ Found target gateway: ${gateway.uuid} - ${gateway.dname}`);
            }

            this.uuid = gateway.uuid || '';
            this.custid = gateway.custid || data.login.cid || data.login.custid || '';

            // ✅ Use provider-specific store
            const store = this.getStore();
            store.setGateway({
                connected: true,
                uuid: this.uuid,
                custid: this.custid,
                gatewayName: gateway.dname || gateway.ipAddress || 'SL BUS Gateway'
            });

            const groupList = gateway.groupList || [];
            const groups = [];
            const devices = [];
            
            for (const group of groupList) {
                const nodes = group.ns || [];
                groups.push({
                    groupId: group.groupId,
                    groupName: group.groupName || `Group ${group.groupId}`,
                    gk: group.gk,
                    nodeCount: nodes.length
                });

                for (const node of nodes) {
                    const nodeType = Number(node.nt);
                    const nodeSubType = node.nst || null;
                    const deviceInfo = this._getDeviceType(nodeType, nodeSubType);
                    
                    devices.push({
                        node: Number(node.nk),
                        mqttNode: Math.floor(Number(node.nk) / 2),
                        name: node.nn || `Node ${node.nk}`,
                        nodeType: nodeType,
                        nodeSubType: nodeSubType,
                        deviceType: deviceInfo.type,
                        deviceName: deviceInfo.name,
                        hasBrightness: deviceInfo.hasBrightness || false,
                        hasTemperature: deviceInfo.hasTemperature || false,
                        groupId: group.groupId,
                        groupName: group.groupName || `Group ${group.groupId}`,
                        power: false,
                        brightness: 0,
                        temperature: 4000,
                        online: true,
                        lastUpdate: Date.now()
                    });
                }
            }

            const scenes = this._extractScenesFromLogin(data);
            const sensors = this._extractSensorsFromLogin(data);

            // ✅ Use provider-specific store
            store.setGroups(groups);
            store.setDevices(devices);
            store.setScenes(scenes);
            store.setSensors(sensors);

            await this._getAccessToken();
            
            return { 
                success: true, 
                uuid: this.uuid, 
                custid: this.custid,
                deviceCount: devices.length,
                groupCount: groups.length,
                sceneCount: scenes.length,
                sensorCount: sensors.length
            };

        } catch (error) {
            logger.error('❌ Login error:', error.message);
            if (error.response) {
                logger.error('Response data:', error.response.data);
            }
            this.getStore().setGatewayConnected(false);
            return { success: false, error: error.message };
        }
    }

    // ============================================
    // DALI BUS SCAN - From your CLI tool
    // ============================================

    async scanDALINodes() {
        logger.info('🔍 Scanning DALI bus for all nodes...');
        
        // DALI Constants
        const DALI = {
            Node_Initialize: 165,
            Node_Terminate: 161,
            Node_DTR: 163,
            Node_DTR1: 195,
            Node_DTR2: 197,
            Node_Enable_Device_Type: 193,
            DALICMD_QR_DEVTYPE: 153,
            Flag_Reply_Expected: 128,
            Time_Default: 120,
            Time_Short: 40
        };

        // Helper to create DALI packet
        function getDaliphyPkt(byte1, byte2, flags, time) {
            return [0, 2, byte1, byte2, 0, 0, flags || 0, time || 120];
        }

        const packets = [];
        
        // Initialize
        packets.push(getDaliphyPkt(DALI.Node_Initialize, 0, 0, DALI.Time_Short));
        packets.push(getDaliphyPkt(DALI.Node_Initialize, 0, 0, DALI.Time_Default));
        
        // Query all 64 nodes
        for (let i = 0; i < 64; i++) {
            const address = (i * 2) + 1;
            packets.push(getDaliphyPkt(address, DALI.DALICMD_QR_DEVTYPE, DALI.Flag_Reply_Expected, DALI.Time_Short));
        }
        
        // Terminate
        packets.push(getDaliphyPkt(DALI.Node_Terminate, 0, 0, DALI.Time_Short));
        packets.push(getDaliphyPkt(DALI.Node_Terminate, 0, 0, DALI.Time_Default));

        try {
            // Send packets in chunks of 24
            const allResponses = [];
            const chunkSize = 24;
            
            for (let i = 0; i < packets.length; i += chunkSize) {
                const chunk = packets.slice(i, i + chunkSize);
                const encoded = encodePkt(chunk);
                
                const payload = {
                    cmd: { dlpkt: { fwd: encoded } },
                    uuid: this.uuid,
                    access_token: this.accessToken
                };

                const response = await axios.post(API.COMMAND, payload, {
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 30000
                });
                
                if (response.data && response.data.data && response.data.data.dlpkt) {
                    allResponses.push(response.data.data.dlpkt.ans);
                } else if (response.data && response.data.dlpkt) {
                    allResponses.push(response.data.dlpkt.ans);
                }
            }

            const combinedResponse = allResponses.join('');
            
            if (!combinedResponse) {
                logger.warn('⚠️ No response from DALI scan');
                return [];
            }

            // Parse response
            const decoded = this._decodeResponse(combinedResponse);
            
            if (!decoded || decoded.length === 0) {
                return [];
            }

            const nodes = [];
            for (let i = 2; i < decoded.length - 2 && (i - 2) < 64; i++) {
                const pkt = decoded[i];
                if (pkt && pkt.isReplyReceived && pkt.isReplyReceived()) {
                    const address = i - 2;
                    const deviceType = pkt.getAns ? pkt.getAns() : 0;
                    
                    // Skip if device type is 0 or 255 (unassigned or controller)
                    if (deviceType === 0 || deviceType === 255) continue;
                    
                    const deviceInfo = this._getDeviceType(deviceType, null);
                    
                    nodes.push({
                        node: address,
                        name: `Node ${address}`,
                        nodeType: deviceType,
                        deviceType: deviceInfo.type || 'switch',
                        deviceName: deviceInfo.name || 'Switch',
                        hasBrightness: deviceInfo.hasBrightness || false,
                        hasTemperature: deviceInfo.hasTemperature || false,
                        groupId: 'GA',
                        groupName: 'Group GA',
                        power: false,
                        brightness: 0,
                        temperature: 4000,
                        online: true,
                        lastUpdate: Date.now()
                    });
                }
            }

            logger.info(`✅ DALI scan complete: Found ${nodes.length} nodes`);
            return nodes;

        } catch (error) {
            logger.error('❌ DALI scan failed:', error.message);
            return [];
        }
    }

    // Add this helper method to decode response
    _decodeResponse(encoded) {
        if (!encoded) return [];
        
        const result = [];
        let i = 0;
        
        while (i < encoded.length) {
            const values = [];
            
            if (encoded[i] === 'w') {
                i++;
            }
            
            for (let byteIdx = 0; byteIdx < 8; byteIdx++) {
                if (i >= encoded.length) break;
                
                const c = encoded[i];
                let val;
                
                if (c === ';') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) - 59;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'x') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 189;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'y') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 126;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'z') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 63;
                        i++;
                    } else {
                        break;
                    }
                } else {
                    val = encoded.charCodeAt(i);
                    i++;
                }
                
                values.push(val);
            }
            
            if (values.length === 8) {
                const pkt = {
                    bus_id: values[0],
                    cnt: values[1],
                    byte1: values[2],
                    byte2: values[3],
                    byte3: values[4],
                    ans: values[5],
                    flags: values[6],
                    time: values[7],
                    isReplyReceived: function() { return (this.flags & 64) === 64; },
                    getAns: function() { return this.ans; }
                };
                result.push(pkt);
            }
        }
        
        return result;
    }

    // Helper to send bulk packets
    async _sendBulkPackets(packets) {
        if (this.isLocal && this.gatewayIp) {
            try {
                const response = await axios.post(`${this.baseUrl}/api/command`, {
                    packets: packets
                }, {
                    timeout: 30000
                });
                return response.data;
            } catch (error) {
                throw new Error(`Local scan failed: ${error.message}`);
            }
        }

        if (!this.accessToken || !this.uuid) {
            throw new Error('Not authenticated');
        }

        // For cloud mode, we need to split packets (max 24 per request)
        const splitSize = 24;

        const chunks = [];

        for (let i = 0; i < packets.length; i += splitSize) {
            chunks.push(packets.slice(i, i + splitSize));
        }

        const responses = await Promise.all(
            chunks.map(async (chunk, index) => {

                const encoded = encodePkt(chunk);

                const payload = {
                    cmd: {
                        dlpkt: {
                            fwd: encoded
                        }
                    },
                    uuid: this.uuid,
                    access_token: this.accessToken
                };

                try {

                    console.log(
                        `🚀 Sending cloud chunk ${index + 1}/${chunks.length} with ${chunk.length} packets`
                    );

                    const response = await axios.post(
                        API.COMMAND,
                        payload,
                        {
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            timeout: 30000
                        }
                    );

                    if (response.data?.data?.dlpkt) {
                        return response.data.data.dlpkt.ans;
                    }

                    if (response.data?.dlpkt) {
                        return response.data.dlpkt.ans;
                    }

                    return '';

                } catch (error) {

                    logger.error(
                        `❌ Cloud chunk ${index + 1} failed:`,
                        error.message
                    );

                    throw error;
                }
            })
        );

        return responses.join('');
    }

    // Decode response
    _decodeResponse(encoded) {
        if (!encoded) return [];
        
        const result = [];
        let i = 0;
        
        while (i < encoded.length) {
            const values = [];
            
            if (encoded[i] === 'w') {
                i++;
            }
            
            for (let byteIdx = 0; byteIdx < 8; byteIdx++) {
                if (i >= encoded.length) break;
                
                const c = encoded[i];
                let val;
                
                if (c === ';') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) - 59;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'x') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 189;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'y') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 126;
                        i++;
                    } else {
                        break;
                    }
                } else if (c === 'z') {
                    i++;
                    if (i < encoded.length) {
                        val = encoded.charCodeAt(i) + 63;
                        i++;
                    } else {
                        break;
                    }
                } else {
                    val = encoded.charCodeAt(i);
                    i++;
                }
                
                values.push(val);
            }
            
            if (values.length === 8) {
                const pkt = {
                    bus_id: values[0],
                    cnt: values[1],
                    byte1: values[2],
                    byte2: values[3],
                    byte3: values[4],
                    ans: values[5],
                    flags: values[6],
                    time: values[7],
                    isReplyReceived: function() { return (this.flags & 64) === 64; },
                    getAns: function() { return this.ans; }
                };
                result.push(pkt);
            }
        }
        
        return result;
    }

    // ============================================
    // EXISTING METHODS
    // ============================================

    _getDeviceType(nt, nst) {
        if (nt === 8) {
            if (nst === 'tc') {
                return { type: 'white_tunable', name: 'Tunable White', hasBrightness: true, hasTemperature: true };
            } else if (nst === 'rgb') {
                return { type: 'rgb', name: 'RGB Light', hasBrightness: true, hasTemperature: false };
            }
        }
        
        const nodeInfo = NODE_TYPES[nt];
        if (nodeInfo) {
            return {
                type: nodeInfo.type,
                name: nodeInfo.name,
                hasBrightness: nodeInfo.hasBrightness || false,
                hasTemperature: nodeInfo.hasTemperature || false
            };
        }
        
        return { type: 'switch', name: 'Switch', hasBrightness: false, hasTemperature: false };
    }

    _extractScenesFromLogin(loginData) {
        const scenes = [];
        const groups = loginData.login?.data?.dnsListData?.[0]?.groupList || [];
        
        for (const group of groups) {
            if (group.scenes && Array.isArray(group.scenes)) {
                for (const scene of group.scenes) {
                    scenes.push({
                        sceneId: scene.sceneId || scene.id || scene.sid || scene.sceneNo,
                        sceneName: scene.sceneName || scene.name || `Scene ${scene.sceneId}`,
                        sceneType: 'group_scene',
                        groupId: group.groupId,
                        groupName: group.groupName,
                        nodes: this._extractNodesFromScene(scene)
                    });
                }
            }
            
            if (group.sceneList && Array.isArray(group.sceneList)) {
                for (const scene of group.sceneList) {
                    scenes.push({
                        sceneId: scene.sceneId || scene.id || scene.sid || scene.sceneNo,
                        sceneName: scene.sceneName || scene.name || `Scene ${scene.sceneId}`,
                        sceneType: 'group_scene',
                        groupId: group.groupId,
                        groupName: group.groupName,
                        nodes: this._extractNodesFromScene(scene)
                    });
                }
            }
            
            for (const key of Object.keys(group)) {
                if (key.match(/^S\d+$/)) {
                    const sceneData = group[key];
                    scenes.push({
                        sceneId: key,
                        sceneName: sceneData.sn || sceneData.sceneName || sceneData.name || `Scene ${key}`,
                        sceneType: 'saved_scene',
                        groupId: group.groupId,
                        groupName: group.groupName,
                        sceneKey: sceneData.sk || parseInt(key.replace('S', '')),
                        nodes: this._extractNodesFromScene(sceneData)
                    });
                }
            }
        }
        
        return scenes;
    }

    _extractNodesFromScene(scene) {
        const nodes = [];
        const possibleNodeFields = ['nodes', 'ns', 'nodeList', 'node'];
        
        for (const field of possibleNodeFields) {
            if (scene[field] && Array.isArray(scene[field])) {
                for (const node of scene[field]) {
                    nodes.push({
                        node: Number(node.nk || node.node || node.ad || node.id || 0),
                        value: Number(node.vl || node.value || 0),
                        action: node.action || null
                    });
                }
                if (nodes.length > 0) break;
            }
        }
        
        if (nodes.length === 0 && scene.nk !== undefined) {
            nodes.push({
                node: Number(scene.nk || scene.node || 0),
                value: Number(scene.vl || scene.value || 0),
                action: scene.action || null
            });
        }
        
        return nodes;
    }

    _extractSensorsFromLogin(loginData) {
        const sensors = [];
        const possiblePaths = [
            () => loginData.login?.data?.sensorList,
            () => loginData.login?.data?.dnsListData?.[0]?.sensorList,
            () => loginData.sensors,
            () => loginData.sensorList
        ];

        for (const getSensors of possiblePaths) {
            try {
                const sensorData = getSensors();
                if (sensorData && Array.isArray(sensorData) && sensorData.length > 0) {
                    for (const sensor of sensorData) {
                        sensors.push({
                            sensorId: sensor.sensorId || sensor.id || sensor.sid,
                            sensorName: sensor.sensorName || sensor.name || 'Unnamed Sensor',
                            sensorType: sensor.sensorType || sensor.type || 'unknown',
                            value: sensor.value || 0,
                            unit: sensor.unit || null,
                            node: sensor.node || null,
                            groupId: sensor.groupId || null,
                            online: true,
                            lastUpdate: Date.now()
                        });
                    }
                    break;
                }
            } catch (error) {}
        }
        return sensors;
    }

    async _getAccessToken() {
        try {
            const response = await axios.post(API.ACCESS_TOKEN, {
                grant_type: 'smartapp_token',
                user: this.email,
                password: this.password
            });
            
            this.accessToken = response.data.access_token;
            this.getStore().setGateway({ accessToken: this.accessToken });
            return this.accessToken;
        } catch (error) {
            throw new Error('Failed to get access token: ' + error.message);
        }
    }

    async _sendPacket(packet) {
        if (this.isLocal && this.gatewayIp) {
            try {
                const response = await axios.post(`${this.baseUrl}/api/command`, {
                    packet: packet
                }, {
                    timeout: 60000
                });
                return response.data;
            } catch (error) {
                throw new Error(`Local command failed: ${error.message}`);
            }
        }

        if (!this.accessToken || !this.uuid) {
            throw new Error('Not authenticated');
        }

        const encoded = encodePkt(packet);
        const payload = {
            cmd: { dlpkt: { fwd: encoded } },
            uuid: this.uuid,
            access_token: this.accessToken
        };

        try {
            const response = await axios.post(API.COMMAND, payload, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 60000
            });
            return response.data;
        } catch (error) {
            if (error.code === 'ECONNABORTED') {
                throw new Error('Command timeout - gateway not responding');
            }
            throw new Error(`Command failed: ${error.message}`);
        }
    }

    async turnOn(node) {
        const packet = [0, 2, (node * 2) + 1, 5, 0, 0, 0, 120];
        return this._sendPacket(packet);
    }

    async turnOff(node) {
        const packet = [0, 2, (node * 2) + 1, 0, 0, 0, 0, 120];
        return this._sendPacket(packet);
    }

    // level is ALWAYS 0-100 (frontend/backend/DB scale). This is the only
    // place in the codebase allowed to convert to the DALI 0-254 wire scale.
    async setBrightness(node, level) {
        const pct = Math.max(0, Math.min(100, Number(level) || 0));
        const daliLevel = percentToDali254(pct);
        const packet = [0, 2, node * 2, daliLevel, 0, 0, 128, 120];
        return this._sendPacket(packet);
    }

    async setTemperature(node, kelvin) {
        const mirek = Math.round(1000000 / kelvin);
        const low = mirek & 0xFF;
        const high = (mirek >> 8) & 0xFF;
        const addr = (node * 2) + 1;

        const packets = [
            [0, 2, 165, 0, 0, 0, 0, 40],
            [0, 2, 165, 0, 0, 0, 0, 120],
            [0, 2, 163, low, 0, 0, 0, 120],
            [0, 2, 195, high, 0, 0, 0, 120],
            [0, 2, 193, 8, 0, 0, 0, 120],
            [0, 2, addr, 231, 0, 0, 0, 120],
            [0, 2, 193, 8, 0, 0, 0, 120],
            [0, 2, addr, 226, 0, 0, 0, 120],
            [0, 2, 161, 0, 0, 0, 0, 40],
            [0, 2, 161, 0, 0, 0, 0, 120]
        ];

        let lastResponse = null;
        for (const pkt of packets) {
            lastResponse = await this._sendPacket(pkt);
        }
        return lastResponse;
    }

    async turnOnMultiple(nodes) {
        const packets = nodes.map(({ node }) => [
            0,
            2,
            (node * 2) + 1,
            5,
            0,
            0,
            0,
            120
        ]);

        return this._sendBulkPackets(packets);
    }

    async turnOffMultiple(nodes) {
        const packets = nodes.map(({ node }) => [
            0,
            2,
            (node * 2) + 1,
            0,
            0,
            0,
            0,
            120
        ]);

        return this._sendBulkPackets(packets);
    }

    async setBrightnessMultiple(nodes, level) {
        const pct = Math.max(0, Math.min(100, Number(level) || 0));
        const daliLevel = percentToDali254(pct);

        const packets = nodes.map(({ node }) => [
            0,
            2,
            node * 2,
            daliLevel,
            0,
            0,
            128,
            120
        ]);

        return this._sendBulkPackets(packets);
    }
}

// ============================================
// EXPORT
// ============================================

const slbusService = {
    _clients: new Map(),  // ✅ Store clients by provider ID

    login: async (email, password, targetUuid = null, providerId = null) => {
        const client = new SLBusClient(email, password, targetUuid, providerId);
        const result = await client.login();
        if (result.success && providerId) {
            slbusService._clients.set(providerId, client);
            logger.info(`✅ Client stored for provider ${providerId}`);
        }
        return result;
    },

    getClient: (providerId) => {
        if (!providerId) {
            logger.warn('⚠️ getClient called without providerId, returning first client');
            const firstClient = slbusService._clients.values().next().value;
            return firstClient || null;
        }
        return slbusService._clients.get(providerId) || null;
    },

    scanDALINodes: async (providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.scanDALINodes();
    },

    turnOn: async (node, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.turnOn(node);
    },

    turnOff: async (node, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.turnOff(node);
    },

    setBrightness: async (node, level, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.setBrightness(node, level);
    },

    setTemperature: async (node, kelvin, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.setTemperature(node, kelvin);
    },

    turnOnMultiple: async (nodes, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.turnOnMultiple(nodes);
    },

    turnOffMultiple: async (nodes, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.turnOffMultiple(nodes);
    },

    setBrightnessMultiple: async (nodes, level, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.setBrightnessMultiple(nodes, level);
    },

    setTemperatureMultiple: async (nodes, kelvin, providerId = null) => {
        const client = slbusService.getClient(providerId);
        if (!client) throw new Error('Not logged in');
        return client.setTemperatureMultiple(nodes, kelvin);
    },

    getDevices: (providerId = null) => {
        // ✅ Get provider-specific store
        if (providerId) {
            const store = getStore(providerId);
            return store.getDevices();
        }
        // Fallback: get from first available store
        for (const [pid, client] of slbusService._clients) {
            const store = getStore(pid);
            const devices = store.getDevices();
            if (devices && devices.length > 0) {
                return devices;
            }
        }
        return [];
    }
};

// Expose the conversion helpers so other files within the SL BUS provider
// (namely mqtt.js, which normalizes incoming device-status values before
// they reach the Store) share this exact math instead of re-implementing it.
slbusService.percentToDali254 = percentToDali254;
slbusService.dali254ToPercent = dali254ToPercent;

module.exports = slbusService;