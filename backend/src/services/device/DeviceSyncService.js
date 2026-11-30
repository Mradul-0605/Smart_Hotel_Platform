const { Device, Provider } = require('../../models');
const { getProviderManager, initializeProviders } = require('../../providers');
const { getIO } = require('../../socket');
const logger = require('../../utils/logger');

const normalizeAtombergState = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  return {
    isOn: raw.power === true,
    speed: raw.speed ?? 0,
    sleep: raw.sleep ?? false,
    timer: raw.timer ?? 0,
  };
};

class DeviceSyncService {
  constructor() {
    this.interval = null;
    this.isRunning = false;
    this.isSyncing = false;
    this.pollIntervalMs = parseInt(process.env.DEVICE_SYNC_INTERVAL_MS, 10) || 10000;
    this.lastNormalizedStates = new Map();
  }

  async start() {
    if (this.isRunning) return;
    await initializeProviders();
    this.isRunning = true;
    logger.info(`🔄 Starting DeviceSyncService (interval: ${this.pollIntervalMs}ms)`);
    await this.syncDevices();
    this.interval = setInterval(async () => {
      await this.syncDevices();
    }, this.pollIntervalMs);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
    logger.info('⏹️ DeviceSyncService stopped');
  }

  async syncDevices() {
    if (this.isSyncing) {
      logger.debug('Sync already in progress, skipping...');
      return;
    }
    this.isSyncing = true;

    try {
      const devices = await Device.findAll({
        where: { is_visible: true },
        include: [
          {
            model: Provider,
            as: 'provider',
            where: { type: 'atomberg', is_active: true },
            required: true,
          },
        ],
      });

      if (devices.length === 0) {
        this.isSyncing = false;
        return;
      }

      const providerManager = getProviderManager();
      const io = getIO();

      for (const device of devices) {
        try {
          const adapter = providerManager.getAdapter(device.provider_id);
          if (!adapter) {
            logger.warn(`Adapter not found for provider ${device.provider_id}`);
            continue;
          }

          // Always fetch the actual provider state
          const rawState = await adapter.getDeviceState(device.provider_device_id);
          if (!rawState) continue;

          const normalizedNew = normalizeAtombergState(rawState);
          if (!normalizedNew) continue;

          const hasCached = this.lastNormalizedStates.has(device.id);

          if (!hasCached) {
            // First observation – initialize cache with actual provider state
            this.lastNormalizedStates.set(device.id, normalizedNew);
            await device.update({
              current_state: rawState,
              last_sync: new Date(),
            });
            logger.info(`📦 Device ${device.id} cached initial state from provider`);
            continue;
          }

          const normalizedLast = this.lastNormalizedStates.get(device.id);

          if (!this.statesEqual(normalizedNew, normalizedLast)) {
            await device.update({
              current_state: rawState,
              last_sync: new Date(),
            });

            this.lastNormalizedStates.set(device.id, normalizedNew);

            const io = getIO();
            io.to(`room_${device.room_id}`).emit('device:state-update', {
              deviceId: device.id,
              roomId: device.room_id,
              sectionId: device.section_id,
              category: device.category,
              state: normalizedNew,
              timestamp: new Date().toISOString(),
            });

            logger.info(`📡 Device ${device.id} state changed and emitted`);
          }
        } catch (error) {
          logger.error(`Failed to sync device ${device.id}:`, error.message);
        }
      }
    } catch (error) {
      logger.error('DeviceSyncService sync error:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  statesEqual(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return (
      a.isOn === b.isOn &&
      a.speed === b.speed &&
      a.sleep === b.sleep &&
      a.timer === b.timer
    );
  }
}

module.exports = new DeviceSyncService();