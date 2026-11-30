const { gatewayService } = require('../../providers/sl-bus/gateway');
const { Device, Room, Section, Provider } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const logger = require('../../utils/logger');
const { getProviderManager } = require('../../providers');

class SLBusController {
    // Get all nodes
    async getNodes(req, res, next) {
        try {
            let nodes = gatewayService.getDevices();
            
            if (!nodes || nodes.length === 0) {
                logger.info('No nodes in store, scanning DALI bus...');
                nodes = await gatewayService.scanDALIBus();
            }
            
            const devices = await Device.findAll({
                attributes: ['id', 'provider_device_id', 'room_id', 'section_id', 'name', 'category', 'current_state']
            });

            const deviceMap = {};
            devices.forEach(d => {
                deviceMap[d.provider_device_id] = {
                    device_id: d.id,
                    room_id: d.room_id,
                    section_id: d.section_id,
                    device_name: d.name,
                    category: d.category,
                    state: d.current_state
                };
            });

            const result = nodes.map(node => {
                const key = `${node.node}_${node.groupId || 'GA'}`;
                const assigned = !!deviceMap[key];
                return {
                    node: node.node,
                    groupId: node.groupId || 'GA',
                    groupName: node.groupName || 'Group GA',
                    name: node.name || `Node ${node.node}`,
                    deviceType: node.deviceType,
                    deviceName: node.deviceName,
                    hasBrightness: node.hasBrightness || false,
                    hasTemperature: node.hasTemperature || false,
                    power: node.power || false,
                    brightness: node.brightness || 0,
                    temperature: node.temperature || 4000,
                    online: node.online !== false,
                    assigned: assigned,
                    device_id: assigned ? deviceMap[key].device_id : null,
                    room_id: assigned ? deviceMap[key].room_id : null,
                    device_name: assigned ? deviceMap[key].device_name : null,
                    state: assigned ? deviceMap[key].state : null
                };
            });

            res.json({
                success: true,
                nodes: result,
                total: result.length,
                assigned: result.filter(n => n.assigned).length,
                unassigned: result.filter(n => !n.assigned).length,
                gateway: gatewayService.getStatus()
            });
        } catch (error) {
            logger.error('Error getting SL Bus nodes:', error);
            next(error);
        }
    }

    // Get unassigned nodes
    async getUnassignedNodes(req, res, next) {
        try {
            let nodes = gatewayService.getDevices();
            
            if (!nodes || nodes.length === 0) {
                nodes = await gatewayService.scanDALIBus();
            }
            
            const devices = await Device.findAll({
                attributes: ['provider_device_id']
            });

            const assignedIds = new Set(devices.map(d => d.provider_device_id));

            const unassigned = nodes
                .filter(node => !assignedIds.has(`${node.node}_${node.groupId || 'GA'}`))
                .map(node => ({
                    node: node.node,
                    groupId: node.groupId || 'GA',
                    groupName: node.groupName || 'Group GA',
                    name: node.name || `Node ${node.node}`,
                    deviceType: node.deviceType,
                    deviceName: node.deviceName,
                    hasBrightness: node.hasBrightness || false,
                    hasTemperature: node.hasTemperature || false
                }));

            res.json({
                success: true,
                nodes: unassigned,
                total: unassigned.length
            });
        } catch (error) {
            next(error);
        }
    }

    // Scan for devices - called by "Scan for Devices" button
    async scanForDevices(req, res, next) {
        try {
            logger.info('🔍 Manual scan triggered by user');
            const nodes = await gatewayService.scanDALIBus();
            
            const devices = await Device.findAll({
                attributes: ['provider_device_id']
            });
            const assignedIds = new Set(devices.map(d => d.provider_device_id));

            const result = nodes.map(node => ({
                node: node.node,
                groupId: node.groupId || 'GA',
                groupName: node.groupName || 'Group GA',
                name: node.name || `Node ${node.node}`,
                deviceType: node.deviceType,
                deviceName: node.deviceName,
                hasBrightness: node.hasBrightness || false,
                hasTemperature: node.hasTemperature || false,
                power: node.power || false,
                brightness: node.brightness || 0,
                temperature: node.temperature || 4000,
                assigned: assignedIds.has(`${node.node}_${node.groupId || 'GA'}`)
            }));

            res.json({
                success: true,
                message: `Scan complete. Found ${result.length} nodes.`,
                nodes: result,
                total: result.length
            });
        } catch (error) {
            logger.error('Scan failed:', error);
            next(error);
        }
    }

    // Refresh nodes
    async refreshNodes(req, res, next) {
        try {
            const { email, password, isLocal, gatewayIp } = req.body;

            if (email && password) {
                logger.info('🔄 Re-logging to SL Bus...');
                await gatewayService.login(email, password, isLocal || false, gatewayIp);
            }

            const nodes = await gatewayService.scanDALIBus();
            const status = gatewayService.getStatus();

            res.json({
                success: true,
                message: 'Nodes refreshed successfully',
                nodes: nodes,
                total: nodes.length,
                gateway: {
                    connected: status.connected,
                    uuid: status.uuid,
                    custid: status.custid,
                    gatewayName: status.gatewayName
                }
            });
        } catch (error) {
            logger.error('Error refreshing nodes:', error);
            next(error);
        }
    }

    // Assign node to room
    async assignNode(req, res, next) {
        try {
            const { node, groupId } = req.params;
            const { roomId, sectionId, deviceName } = req.body;

            if (!roomId) {
                throw new AppError('Room ID is required', 400);
            }

            const slNode = gatewayService.getDevice(parseInt(node), groupId);
            if (!slNode) {
                throw new AppError(`Node ${node} in group ${groupId} not found`, 404);
            }

            const room = await Room.findByPk(roomId);
            if (!room) {
                throw new AppError('Room not found', 404);
            }

            const provider = await Provider.findOne({
                where: { type: 'sl_bus', is_active: true }
            });

            if (!provider) {
                throw new AppError('No SL Bus provider found', 400);
            }

            const providerDeviceId = `${node}_${groupId}`;

            const existing = await Device.findOne({
                where: { provider_device_id: providerDeviceId }
            });

            let device;
            if (existing) {
                await existing.update({
                    room_id: roomId,
                    section_id: sectionId || existing.section_id,
                    name: deviceName || existing.name
                });
                device = existing;
            } else {
                const category = this._mapCategory(slNode.deviceType);
                const capabilities = this._getCapabilities(slNode);

                device = await Device.create({
                    room_id: roomId,
                    section_id: sectionId || null,
                    provider_id: provider.id,
                    provider_device_id: providerDeviceId,
                    name: deviceName || slNode.name || `Node ${node}`,
                    category: category,
                    capabilities: capabilities,
                    current_state: {
                        power: slNode.power || false,
                        brightness: slNode.brightness || 0,
                        temperature: slNode.temperature || 4000
                    },
                    is_visible: true,
                    display_order: 0
                });
            }

            res.json({
                success: true,
                message: existing ? 'Device updated' : 'Node assigned',
                device: device
            });
        } catch (error) {
            logger.error('Error assigning node:', error);
            next(error);
        }
    }

    // Unassign node
    async unassignNode(req, res, next) {
        try {
            const { node, groupId } = req.params;
            const providerDeviceId = `${node}_${groupId}`;

            const device = await Device.findOne({
                where: { provider_device_id: providerDeviceId }
            });

            if (!device) {
                throw new AppError('Device not found', 404);
            }

            await device.destroy();

            res.json({
                success: true,
                message: 'Node unassigned successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    // Control node
    async controlNode(req, res, next) {
        try {
            const { node, groupId } = req.params;
            const { action, value } = req.body;

            if (!action) {
                throw new AppError('Action required', 400);
            }

            const providerDeviceId = `${node}_${groupId}`;
            const device = await Device.findOne({
                where: { provider_device_id: providerDeviceId }
            });

            if (!device) {
                throw new AppError('Device not assigned', 404);
            }

            const result = await gatewayService.controlDevice(
                parseInt(node),
                groupId,
                action,
                value
            );

            if (!result.success) {
                throw new AppError(result.error || 'Control failed', 400);
            }

            const updates = {};
            if (action === 'power') {
                updates.current_state = { ...device.current_state, power: value };
            } else if (action === 'brightness') {
                updates.current_state = { ...device.current_state, brightness: value };
            } else if (action === 'temperature') {
                updates.current_state = { ...device.current_state, temperature: value };
            }

            if (Object.keys(updates).length > 0) {
                await device.update(updates);
            }

            res.json({
                success: true,
                message: `Node ${action} executed`
            });
        } catch (error) {
            logger.error('Error controlling node:', error);
            next(error);
        }
    }

    // Master control for room
    async masterControl(req, res, next) {
    try {
        const { roomId } = req.params;
        let { action, value } = req.body;

        if (!action) {
            throw new AppError("Action required", 400);
        }

        // Normalize actions
        switch (action) {
            case "turn_on":
                action = "power";
                value = true;
                break;

            case "turn_off":
                action = "power";
                value = false;
                break;

            case "set_brightness":
                action = "brightness";
                break;

            case "set_color_temperature":
            case "temperature":
            case "color_temperature":
                action = "temperature";
                break;
        }

        const devices = await Device.findAll({
            where: {
                room_id: roomId,
                is_visible: true,
                category: "light"
            }
        });

        if (devices.length === 0) {
            throw new AppError("No lights found", 404);
        }

        const providerManager = getProviderManager();

// Reconnect each provider only once
const providerIds = [...new Set(devices.map(d => d.provider_id))];

for (const providerId of providerIds) {
    try {
        providerManager.getAdapter(providerId);
    } catch (e) {
        logger.info(`Initializing Provider ${providerId}...`);
        await providerManager.reconnectProvider(providerId);
    }
}

const groupedProviders = {};

for (const device of devices) {
    if (!groupedProviders[device.provider_id]) {
        groupedProviders[device.provider_id] = [];
    }
    groupedProviders[device.provider_id].push(device);
}

const results = [];

for (const providerId of Object.keys(groupedProviders)) {

    const adapter = providerManager.getAdapter(Number(providerId));

    if (
        adapter.client &&
        typeof adapter.client.turnOnMultiple === "function"
    ) {

        const nodes = groupedProviders[providerId].map(device => {

            const [node, groupId] = device.provider_device_id.split("_");

            return {
                node: Number(node),
                groupId
            };

        });

        if (action === "power") {

            if (value)
                await adapter.client.turnOnMultiple(nodes);
            else
                await adapter.client.turnOffMultiple(nodes);

        } else if (action === "brightness") {

            await adapter.client.setBrightnessMultiple(nodes, value);

        } else {

            await Promise.all(

                groupedProviders[providerId].map(device =>
                    providerManager.controlDevice(
                        device.provider_id,
                        device.provider_device_id,
                        {
                            action: "set_temperature",
                            value
                        }
                    )
                )

            );

        }

    } else {

        await Promise.all(

            groupedProviders[providerId].map(async device => {

                let command;

                if (action === "power") {

                    command = {
                        action: value ? "turn_on" : "turn_off"
                    };

                } else if (action === "brightness") {

                    command = {
                        action: "set_brightness",
                        value
                    };

                } else {

                    command = {
                        action: "set_temperature",
                        value
                    };

                }

                await providerManager.controlDevice(
                    device.provider_id,
                    device.provider_device_id,
                    command
                );

            })

        );

    }

    for (const device of groupedProviders[providerId]) {

        const newState = {
            ...(device.current_state || {})
        };

        if (action === "power")
            newState.power = value;

        if (action === "brightness") {
            newState.brightness = value;
            newState.power = value > 0;
        }

        if (action === "temperature")
            newState.temperature = value;

        await device.update({
            current_state: newState,
            last_sync: new Date()
        });

        results.push({
            device: device.name,
            success: true,
            state: newState
        });

    }

}

const successCount = results.filter(r => r.success).length;

        res.json({
            success: true,
            action,
            value,
            total_devices: devices.length,
            success_count: successCount,
            failure_count: devices.length - successCount,
            results
        });

    } catch (error) {
        logger.error(error);
        next(error);
    }
}
    // Get gateway status
    async getStatus(req, res, next) {
        try {
            const status = gatewayService.getStatus();
            res.json({
                success: true,
                status
            });
        } catch (error) {
            next(error);
        }
    }

    // ============ Helper Methods ============

    _mapCategory(deviceType) {
        const mapping = {
            'led': 'light',
            'rgb': 'light',
            'white_tunable': 'light',
            'dimmer': 'light',
            'switch': 'switch',
            'fan': 'fan',
            'curtain': 'cover',
            'ac': 'climate',
            'plug': 'outlet',
            'controller': 'controller'
        };
        return mapping[deviceType] || 'switch';
    }

    _getCapabilities(node) {
        const caps = ['on_off'];
        if (node.hasBrightness) caps.push('brightness');
        if (node.hasTemperature) caps.push('color_temperature');
        return caps;
    }
}

module.exports = new SLBusController();