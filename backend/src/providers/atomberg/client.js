const axios = require("axios");
const logger = require("../../utils/logger");

const BASE_URL =
    process.env.ATOMBERG_BASE_URL ||
    "https://api.developer.atomberg-iot.com";

class AtombergClient {

    constructor() {
        this.apiKey = process.env.ATOMBERG_API_KEY;
        this.refreshToken = process.env.ATOMBERG_REFRESH_TOKEN;

        this.accessToken = null;
        this.devices = [];
    }

    getHeaders() {
        return {
            "x-api-key": this.apiKey,
            "Authorization": `Bearer ${this.accessToken}`
        };
    }

    async authenticate() {

        if (!this.apiKey || !this.refreshToken) {
            throw new Error(
                "ATOMBERG_API_KEY or ATOMBERG_REFRESH_TOKEN missing"
            );
        }

        const response = await axios.get(
            `${BASE_URL}/v1/get_access_token`,
            {
                headers: {
                    "x-api-key": this.apiKey,
                    "Authorization": `Bearer ${this.refreshToken}`
                }
            }
        );

        if (response.data.status !== "Success") {
            throw new Error(
                response.data.message ||
                "Atomberg authentication failed"
            );
        }

        this.accessToken =
            response.data.message.access_token;

        return {
            success: true
        };
    }

    async getDevices() {

        const response = await axios.get(
            `${BASE_URL}/v1/get_list_of_devices`,
            {
                headers: this.getHeaders()
            }
        );

        if (
            response.data.status !== "Success" ||
            !response.data.message?.devices_list
        ) {
            return [];
        }

        this.devices =
            response.data.message.devices_list;

        return this.devices;
    }

    async getDeviceState(deviceId = "all") {

        const response = await axios.get(
            `${BASE_URL}/v1/get_device_state`,
            {
                headers: this.getHeaders(),
                params: {
                    device_id: deviceId
                }
            }
        );

        if (
            response.data.status !== "Success"
        ) {
            throw new Error(
                response.data.message ||
                "Failed to get Atomberg state"
            );
        }

        return response.data.message.device_state;
    }

    async sendCommand(deviceId, command) {

        const response = await axios.post(
            `${BASE_URL}/v1/send_command`,
            {
                device_id: deviceId,
                command
            },
            {
                headers: {
                    ...this.getHeaders(),
                    "Content-Type": "application/json"
                }
            }
        );

        if (response.data.status !== "Success") {
            throw new Error(
                response.data.message ||
                "Atomberg command failed"
            );
        }

        return response.data;
    }

    async turnOn(deviceId) {
        return this.sendCommand(deviceId, {
            power: true
        });
    }

    async turnOff(deviceId) {
        return this.sendCommand(deviceId, {
            power: false
        });
    }

    async setSpeed(deviceId, speed) {

        speed = Number(speed);

        if (
            !Number.isInteger(speed) ||
            speed < 1 ||
            speed > 6
        ) {
            throw new Error(
                "Fan speed must be between 1 and 6"
            );
        }

        return this.sendCommand(deviceId, {
            speed
        });
    }

    async sleepOn(deviceId) {
        return this.sendCommand(deviceId, {
            sleep: true
        });
    }

    async sleepOff(deviceId) {
        return this.sendCommand(deviceId, {
            sleep: false
        });
    }

    async setTimer(deviceId, timer) {

        timer = Number(timer);

        if (![0, 1, 2, 3, 4].includes(timer)) {
            throw new Error(
                "Invalid timer value"
            );
        }

        return this.sendCommand(deviceId, {
            timer
        });
    }
}

module.exports = AtombergClient;