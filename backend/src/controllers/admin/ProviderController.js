// src/controllers/admin/ProviderController.js
const { Provider, ProviderCredential, Device } = require('../../models');
const { AppError } = require('../../middleware/errorHandler');
const { encrypt, decrypt } = require('../../utils/encryption');
const { getProviderManager, initializeProviders } = require('../../providers');
const logger = require('../../utils/logger');

exports.getProviders = async (req, res, next) => {
    try {
        const providers = await Provider.findAll({
            include: [{ model: ProviderCredential, attributes: ['id'] }]
        });
        res.json({ success: true, providers });
    } catch (error) {
        next(error);
    }
};

exports.createProvider = async (req, res, next) => {
    try {
        const { type, name, config } = req.body;
        
        // Validate based on provider type
        if (type === 'sl_bus') {
            if (!config.email || !config.password) {
                throw new AppError('SL BUS requires email and password', 400);
            }
            if (!config.uuid) {
                throw new AppError('SL BUS requires UUID', 400);
            }
        }
        
        if (type === 'home_assistant') {
            if (!config.url || !config.token) {
                throw new AppError('Home Assistant requires URL and token', 400);
            }
        }
        
        // ✅ Store UUID directly in provider table for SL Bus
        const providerData = {
            type,
            name,
            is_active: true,
            status: 'connecting'
        };
        
        // If SL Bus, store UUID in the provider record
        if (type === 'sl_bus' && config.uuid) {
            providerData.uuid = config.uuid;
        }
        
        const provider = await Provider.create(providerData);
        
        // Encrypt and store credentials (email, password, etc.)
        const encrypted = encrypt(JSON.stringify(config));
        await ProviderCredential.create({
            provider_id: provider.id,
            encrypted_data: encrypted.encrypted,
            iv: encrypted.iv,
            auth_tag: encrypted.authTag
        });
        
        const providerManager = getProviderManager();
        try {
            // ✅ Pass the config with UUID to the adapter
            await providerManager.addProvider(provider, config);
            await provider.update({ status: 'connected', last_health_check: new Date() });
        } catch (error) {
            logger.error('Failed to initialize provider:', error);
            await provider.update({ status: 'error' });
            throw new AppError(`Provider connection failed: ${error.message}`, 400);
        }
        
        res.status(201).json({
            success: true,
            provider: {
                id: provider.id,
                type: provider.type,
                name: provider.name,
                status: provider.status,
                uuid: provider.uuid || null
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.updateProvider = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, is_active, config } = req.body;
        
        const provider = await Provider.findByPk(id, {
            include: [{ model: ProviderCredential }]
        });
        
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        
        // ✅ Prepare update data
        const updateData = { name, is_active };
        
        // ✅ If SL Bus and UUID is provided, update it
        if (provider.type === 'sl_bus' && config && config.uuid) {
            updateData.uuid = config.uuid;
        }
        
        await provider.update(updateData);
        
        if (config) {
            // ✅ If SL Bus, ensure UUID is in config for reconnection
            if (provider.type === 'sl_bus' && provider.uuid) {
                config.uuid = provider.uuid;
            }
            
            const encrypted = encrypt(JSON.stringify(config));
            if (provider.ProviderCredential) {
                await provider.ProviderCredential.update({
                    encrypted_data: encrypted.encrypted,
                    iv: encrypted.iv,
                    auth_tag: encrypted.authTag
                });
            } else {
                await ProviderCredential.create({
                    provider_id: provider.id,
                    encrypted_data: encrypted.encrypted,
                    iv: encrypted.iv,
                    auth_tag: encrypted.authTag
                });
            }
            
            const providerManager = getProviderManager();
            try {
                await providerManager.reconnectProvider(provider.id);
                await provider.update({ status: 'connected', last_health_check: new Date() });
            } catch (error) {
                await provider.update({ status: 'error' });
                throw new AppError(`Provider reconnection failed: ${error.message}`, 400);
            }
        }
        
        res.json({ 
            success: true, 
            provider: {
                id: provider.id,
                type: provider.type,
                name: provider.name,
                status: provider.status,
                uuid: provider.uuid || null
            }
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteProvider = async (req, res, next) => {
    try {
        const { id } = req.params;
        const deviceCount = await Device.count({ where: { provider_id: id } });
        if (deviceCount > 0) {
            throw new AppError(`Cannot delete provider with ${deviceCount} mapped devices`, 400);
        }
        const provider = await Provider.findByPk(id);
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        await provider.destroy();
        res.json({ success: true, message: 'Provider deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.discoverDevices = async (req, res, next) => {
    try {
        const { id } = req.params;
        const provider = await Provider.findByPk(id);
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        const providerManager = getProviderManager();
        let devices;
        try {
            devices = await providerManager.discoverDevices(id);
        } catch (error) {
            if (error.message.includes('not initialized')) {
                await providerManager.reconnectProvider(id);
                devices = await providerManager.discoverDevices(id);
            } else {
                throw error;
            }
        }
        res.json({
            success: true,
            provider: { id: provider.id, name: provider.name, type: provider.type },
            devices,
            count: devices.length
        });
    } catch (error) {
        logger.error('Discover devices error:', error);
        next(error);
    }
};

exports.checkHealth = async (req, res, next) => {
    try {
        const { id } = req.params;
        const provider = await Provider.findByPk(id);
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        const providerManager = getProviderManager();
        let healthy;
        try {
            healthy = await providerManager.healthCheck(id);
        } catch (error) {
            if (error.message.includes('not initialized')) {
                await providerManager.reconnectProvider(id);
                healthy = await providerManager.healthCheck(id);
            } else {
                throw error;
            }
        }
        await provider.update({
            status: healthy ? 'connected' : 'error',
            last_health_check: new Date()
        });
        res.json({ success: true, healthy, provider: { id: provider.id, name: provider.name, status: provider.status } });
    } catch (error) {
        logger.error('Health check error:', error);
        next(error);
    }
};

exports.reconnectProvider = async (req, res, next) => {
    try {
        const { id } = req.params;
        const provider = await Provider.findByPk(id, {
            include: [{ model: ProviderCredential }]
        });
        
        if (!provider) {
            throw new AppError('Provider not found', 404);
        }
        
        if (!provider.ProviderCredential) {
            throw new AppError('Provider credentials not found', 400);
        }
        
        const decrypted = decrypt(
            provider.ProviderCredential.encrypted_data,
            provider.ProviderCredential.iv,
            provider.ProviderCredential.auth_tag
        );
        const config = JSON.parse(decrypted);
        
        // ✅ If SL Bus and UUID is stored in provider table, ensure it's in config
        if (provider.type === 'sl_bus' && provider.uuid) {
            config.uuid = provider.uuid;
        }
        
        const providerManager = getProviderManager();
        await providerManager.addProvider(provider, config);
        await provider.update({ status: 'connected', last_health_check: new Date() });
        
        res.json({
            success: true,
            message: 'Provider reconnected successfully',
            provider: {
                id: provider.id,
                name: provider.name,
                status: provider.status,
                uuid: provider.uuid || null
            }
        });
    } catch (error) {
        logger.error('Reconnect error:', error);
        next(error);
    }
};

exports.reinitializeAll = async (req, res, next) => {
    try {
        const providerManager = getProviderManager();
        providerManager.adapters = new Map();
        providerManager.providerMap = new Map();
        providerManager.initialized = false;
        await providerManager.initialize();
        const status = providerManager.getStatus();
        const providerInfo = providerManager.getAllProviderInfo ? providerManager.getAllProviderInfo() : [];
        res.json({
            success: true,
            message: 'All providers reinitialized successfully',
            providers: providerInfo,
            status: status
        });
    } catch (error) {
        logger.error('Reinitialize error:', error);
        next(error);
    }
};

exports.autoDiscoverAll = async (req, res, next) => {
    try {
        const providers = await Provider.findAll({
            where: { is_active: true, status: 'connected' }
        });
        if (providers.length === 0) {
            return res.json({
                success: true,
                message: 'No active connected providers found',
                providers: []
            });
        }
        const providerManager = getProviderManager();
        const results = {};
        let totalDevices = 0;
        for (const provider of providers) {
            try {
                let devices;
                try {
                    devices = await providerManager.discoverDevices(provider.id);
                } catch (error) {
                    if (error.message.includes('not initialized')) {
                        await providerManager.reconnectProvider(provider.id);
                        devices = await providerManager.discoverDevices(provider.id);
                    } else {
                        throw error;
                    }
                }
                results[provider.name] = {
                    id: provider.id,
                    type: provider.type,
                    success: true,
                    count: devices.length,
                    devices: devices
                };
                totalDevices += devices.length;
            } catch (error) {
                results[provider.name] = {
                    id: provider.id,
                    type: provider.type,
                    success: false,
                    error: error.message
                };
            }
        }
        res.json({
            success: true,
            message: `Discovered ${totalDevices} devices from ${providers.length} providers`,
            providers: results,
            totalDevices
        });
    } catch (error) {
        logger.error('Auto-discover error:', error);
        next(error);
    }
};