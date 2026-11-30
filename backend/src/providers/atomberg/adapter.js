const BaseAdapter = require("../BaseAdapter");
const AtombergClient = require("./client");

class AtombergAdapter extends BaseAdapter {

    constructor() {
        super();

        this._initialized = false;
        this.client = null;
    }

    async initialize(providerId, config) {

        this.providerId = providerId;
        this.config = config;

        this.client = new AtombergClient();

        await this.client.authenticate();

        this._initialized = true;

        return {
            success: true
        };
    }

    async discoverDevices() {

        if (!this._initialized) {
            throw new Error(
                "Atomberg adapter not initialized"
            );
        }

        const devices =
            await this.client.getDevices();

        return devices.map(device => ({
            id: `atomberg_${device.device_id}`,

            name:
                device.name ||
                `Atomberg ${device.model || "Fan"}`,

            type: "fan",

            category: "fan",

            capabilities: [
                "on_off",
                "speed",
                "sleep",
                "timer"
            ],

            provider_data: {
                device_id: device.device_id,
                model: device.model,
                series: device.series
            },

            current_state: {
                power: false,
                speed: 0,
                sleep: false,
                timer: 0
            }
        }));
    }

    async controlDevice(
        providerDeviceId,
        command
    ) {

        if (!this._initialized) {
            throw new Error(
                "Atomberg adapter not initialized"
            );
        }

        const deviceId =
            providerDeviceId.replace(
                "atomberg_",
                ""
            );

        switch (command.action) {

            case "turn_on":
            case "power_on":

                return this.client.turnOn(deviceId);

            case "turn_off":
            case "power_off":

                return this.client.turnOff(deviceId);

            case "set_speed":

                return this.client.setSpeed(
                    deviceId,
                    command.value
                );

            case "sleep_on":

                return this.client.sleepOn(
                    deviceId
                );

            case "sleep_off":

                return this.client.sleepOff(
                    deviceId
                );

            case "set_timer":

                return this.client.setTimer(
                    deviceId,
                    command.value
                );

            default:

                throw new Error(
                    `Unsupported Atomberg action: ${command.action}`
                );
        }
    }

    async getDeviceState(providerDeviceId) {

        const deviceId =
            providerDeviceId.replace(
                "atomberg_",
                ""
            );

        const states =
            await this.client.getDeviceState(
                deviceId
            );

        if (!Array.isArray(states)) {
            return null;
        }

        return states.find(
            d => d.device_id === deviceId
        );
    }

    async healthCheck() {

        try {

            if (!this.client?.accessToken) {
                return false;
            }

            return true;

        } catch {
            return false;
        }
    }

    mapCategory() {
        return "fan";
    }
}

module.exports = AtombergAdapter;