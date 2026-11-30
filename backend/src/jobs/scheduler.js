// src/jobs/scheduler.js

const cron = require('node-cron');
const { getProviderManager } = require('../providers');
const { Device, ActiveStay , Notification, Guest, Room} = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

let jobs = [];

const startScheduler = () => {

    // ==========================================
    // PROVIDER HEALTH CHECK - EVERY 5 MINUTES
    // ==========================================
    jobs.push(
        cron.schedule('*/5 * * * *', async () => {
            try {
                const providerManager = getProviderManager();

                const status = providerManager.getStatus();

                logger.debug(
                    'Health check completed',
                    {
                        providers: Object.keys(status).length
                    }
                );

            } catch (error) {
                logger.error(
                    'Health check failed:',
                    error
                );
            }
        })
    );

    // DEVICE STATE SYNC - EVERY 1 HOUR
jobs.push(
    cron.schedule('0 * * * *', async () => {
        try {

            const devices = await Device.findAll({
                where: {
                    is_visible: true
                },
                include: ['provider']
            });

            const providerManager = getProviderManager();

            let synced = 0;

            for (const device of devices) {
                try {

                    const state = await providerManager.getDeviceState(
                        device.provider_id,
                        device.provider_device_id
                    );

                    if (state) {
                        await device.update({
                            current_state: state,
                            last_sync: new Date()
                        });

                        synced++;
                    }

                } catch (error) {
                }
            }

            if (synced > 0) {
                logger.debug(`Synced ${synced} devices`);
            }

        } catch (error) {
            logger.error('Device sync failed:', error);
        }
    })
);


// ==========================================
// OVERDUE CHECKOUT NOTIFICATION - EVERY 5 MINUTES
// ==========================================
jobs.push(
    cron.schedule('*/5 * * * *', async () => {
        try {
            const now = new Date();
            
            const overdueStays = await ActiveStay.findAll({
                where: {
                    is_active: true,
                    check_out: {
                        [Op.lt]: now
                    },
                    overdue_notified_at: null
                },
                include: [
                    { model: Guest, attributes: ['id', 'name'] },
                    { model: Room, attributes: ['id', 'room_number'] }
                ]
            });

            if (overdueStays.length === 0) return;

            logger.info(`⏰ Found ${overdueStays.length} overdue stay(s) need notification`);

            for (const stay of overdueStays) {
                try {
                    // Create notification for Receptionist
                    await Notification.create({
                        type: 'overdue_checkout',
                        room_id: stay.room_id,
                        guest_id: stay.guest_id,
                        message: `⏰ Room ${stay.Room?.room_number || 'Unknown'} - Guest ${stay.Guest?.name || 'Unknown'} stay time is over! Checkout was at ${new Date(stay.check_out).toLocaleString()}`,
                        is_read: false,
                        is_active: true,
                        metadata: {
                            stayId: stay.id,
                            roomId: stay.room_id,
                            guestId: stay.guest_id,
                            checkoutTime: stay.check_out
                        }
                    });

                    // Create notification for Guest
                    await Notification.create({
                        type: 'guest_overdue_checkout',
                        room_id: stay.room_id,
                        guest_id: stay.guest_id,
                        message: `⏰ Your stay at Room ${stay.Room?.room_number || 'Unknown'} has ended. Please checkout at the reception.`,
                        is_read: false,
                        is_active: true,
                        metadata: {
                            stayId: stay.id,
                            roomId: stay.room_id,
                            checkoutTime: stay.check_out
                        }
                    });

                    // Mark as notified
                    await stay.update({
                        overdue_notified_at: now,
                        guest_notified_at: now,
                        is_overdue: true
                    });

                    // Emit socket events
                    const { getIO } = require('../socket');
                    const io = getIO();
                    
                    // To receptionist
                    io.to('reception').emit('overdue_checkout', {
                        stayId: stay.id,
                        roomNumber: stay.Room?.room_number,
                        guestName: stay.Guest?.name,
                        checkoutTime: stay.check_out
                    });

                    // To guest
                    io.to(`guest_${stay.guest_id}`).emit('overdue_checkout', {
                        message: 'Your stay time is over. Please checkout.',
                        roomNumber: stay.Room?.room_number
                    });

                    logger.info(`✅ Overdue notification sent for stay ${stay.id}`);

                } catch (error) {
                    logger.error(`❌ Failed to send overdue notification for stay ${stay.id}:`, error.message);
                }
            }

        } catch (error) {
            logger.error('❌ Overdue check failed:', error);
        }
    })
);


    // ==========================================
    // CLEANUP OLD NOTIFICATIONS
    // EVERY DAY AT MIDNIGHT
    // ==========================================
  jobs.push(
    cron.schedule('0 0 * * *', async () => {
        try {
            const { Notification } = require('../models');
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 10);

            const deleted = await Notification.destroy({
                where: {
                    created_at: {
                        [Op.lt]: thirtyDaysAgo
                    }
                }
            });

            if (deleted > 0) {
                logger.info(`✅ Cleaned up ${deleted} old notifications`);
            }
        } catch (error) {
            logger.error('Notification cleanup failed:', error);
        }
    })
);


    // ==========================================
    // STARTED
    // ==========================================
    logger.info(
        '✅ Scheduler started'
    );

};


const stopScheduler = () => {

    jobs.forEach(
        job => job.stop()
    );

    jobs = [];

    logger.info(
        '🛑 Scheduler stopped'
    );

};


module.exports = {
    startScheduler,
    stopScheduler
};