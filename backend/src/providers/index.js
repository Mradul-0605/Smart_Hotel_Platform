// src/providers/index.js
const { Provider, ProviderCredential } = require('../models');
const { decrypt } = require('../utils/encryption');
const SLBusAdapter = require('./sl-bus/SLBusAdapter');
const HomeAssistantAdapter = require('./home-assistant/HomeAssistantAdapter');
const logger = require('../utils/logger');
const AtombergAdapter = require('./atomberg/adapter'); 

class ProviderManager {
    constructor() {
        this.adapters = new Map();
        this.providerMap = new Map();
        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) {
            logger.info('⚠️ Provider manager already initialized');
            return;
        }
        
        try {
            logger.info('🔍 Initializing providers...');
            const providers = await Provider.findAll({
                where: { is_active: true },
                include: [{ model: ProviderCredential }]
            });
            
            logger.info(`📦 Found ${providers.length} active providers`);
            
            for (const provider of providers) {
                try {
                    await this._initProvider(provider);
                } catch (error) {
                    logger.error(`Failed to initialize provider ${provider.name}:`, error.message);
                    await provider.update({ status: 'error' });
                }
            }
            
            this.initialized = true;
            logger.info(`✅ Provider manager initialized with ${this.adapters.size} providers`);
            
            for (const [id, adapter] of this.adapters) {
                const provider = providers.find(p => p.id === id);
                logger.info(`   - Provider ${id}: ${provider?.name || 'Unknown'} (${provider?.type || 'Unknown'})`);
            }
        } catch (error) {
            logger.error('Failed to initialize provider manager:', error);
            throw error;
        }
    }

    async _initProvider(provider) {
    if (!provider.ProviderCredential) {
        logger.warn(`⚠️ No credentials found for provider ${provider.name}`);
        return;
    }
    
    try {
        const decrypted = decrypt(
            provider.ProviderCredential.encrypted_data,
            provider.ProviderCredential.iv,
            provider.ProviderCredential.auth_tag
        );
        const config = JSON.parse(decrypted);
        
        // ✅ If SL Bus and UUID exists in provider table, add it to config
        if (provider.type === 'sl_bus' && provider.uuid) {
            config.uuid = provider.uuid;
            logger.info(`📡 Using UUID from database: ${provider.uuid}`);
        }
        
        const adapter = this._createAdapter(provider.type);
        await adapter.initialize(provider.id, config);
        
        this.adapters.set(provider.id, adapter);
        this.providerMap.set(provider.id, {
            id: provider.id,
            name: provider.name,
            type: provider.type,
            status: 'connected',
            uuid: provider.uuid || null  // ✅ Store UUID in provider map
        });
        
        await provider.update({ 
            status: 'connected',
            last_health_check: new Date()
        });
        
        logger.info(`✅ Provider initialized: ${provider.name} (${provider.type}) - ID: ${provider.id}`);
        return true;
    } catch (error) {
        logger.error(`Failed to initialize provider ${provider.name}:`, error.message);
        await provider.update({ status: 'error' });
        return false;
    }
}

    _createAdapter(type) {
        switch(type) {
            case 'sl_bus':
                return new SLBusAdapter();
            case 'home_assistant':
                return new HomeAssistantAdapter();
            case 'atomberg':                      // ADD THIS CASE
                return new AtombergAdapter();
            default:
                throw new Error(`Unknown provider type: ${type}`);
        }
    }

    async addProvider(provider, config) {
    try {
        // ✅ If SL Bus and UUID exists in provider table, add it to config
        if (provider.type === 'sl_bus' && provider.uuid) {
            config.uuid = provider.uuid;
            logger.info(`📡 Using UUID from database: ${provider.uuid}`);
        }
        
        const adapter = this._createAdapter(provider.type);
        await adapter.initialize(provider.id, config);
        
        this.adapters.set(provider.id, adapter);
        this.providerMap.set(provider.id, {
            id: provider.id,
            name: provider.name,
            type: provider.type,
            status: 'connected',
            uuid: provider.uuid || null  // ✅ Store UUID in provider map
        });
        
        await provider.update({ 
            status: 'connected',
            last_health_check: new Date()
        });
        
        logger.info(`✅ Provider added and initialized: ${provider.name} (${provider.type}) - ID: ${provider.id}`);
        return adapter;
    } catch (error) {
        logger.error(`Failed to add provider ${provider.name}:`, error.message);
        throw error;
    }
}

    async reconnectProvider(providerId) {
    const provider = await Provider.findByPk(providerId, {
        include: [{ model: ProviderCredential }]
    });
    
    if (!provider) {
        throw new Error('Provider not found');
    }
    
    this.adapters.delete(providerId);
    this.providerMap.delete(providerId);
    await this._initProvider(provider);
    return this.adapters.get(providerId);
}

    getAdapter(providerId) {
        const adapter = this.adapters.get(Number(providerId));
        if (!adapter) {
            logger.error(`Provider ${providerId} not initialized. Available: ${Array.from(this.adapters.keys()).join(', ')}`);
            throw new Error(`Provider ${providerId} not initialized`);
        }
        return adapter;
    }

    async discoverDevices(providerId) {
        const adapter = this.getAdapter(providerId);
        if (!adapter) {
            throw new Error(`Provider ${providerId} not initialized`);
        }
        return adapter.discoverDevices();
    }

    async controlDevice(providerId, providerDeviceId, command) {
        const adapter = this.getAdapter(providerId);
        return adapter.controlDevice(providerDeviceId, command);
    }

    async getDeviceState(providerId, providerDeviceId) {
        const adapter = this.getAdapter(providerId);
        return adapter.getDeviceState(providerDeviceId);
    }

    async healthCheck(providerId) {
        try {
            const adapter = this.getAdapter(providerId);
            const healthy = await adapter.healthCheck();
            if (!healthy) {
                await this.reconnectProvider(providerId);
            }
            return healthy;
        } catch (error) {
            return false;
        }
    }

    getStatus() {
        const status = {};
        for (const [id, adapter] of this.adapters) {
            const info = this.providerMap.get(id);
            status[id] = {
                connected: true,
                name: info?.name || 'Unknown',
                type: info?.type || 'Unknown'
            };
        }
        return status;
    }

    getProviderInfo(providerId) {
        return this.providerMap.get(Number(providerId));
    }

    async getProviderDetails(providerId) {
    const provider = await Provider.findByPk(providerId);
    if (!provider) return null;
    
    const info = this.providerMap.get(Number(providerId));
    return {
        id: provider.id,
        name: provider.name,
        type: provider.type,
        status: provider.status,
        uuid: provider.uuid,
        is_active: provider.is_active,
        last_health_check: provider.last_health_check,
        connected: info ? true : false
    };
}

    getAllProviderInfo() {
        return Array.from(this.providerMap.values());
    }
}

let providerManagerInstance = null;

const getProviderManager = () => {
    if (!providerManagerInstance) {
        providerManagerInstance = new ProviderManager();
    }
    return providerManagerInstance;
};

const initializeProviders = async () => {
    const manager = getProviderManager();
    await manager.initialize();
    return manager;
};

module.exports = {
    ProviderManager,
    getProviderManager,
    initializeProviders
};