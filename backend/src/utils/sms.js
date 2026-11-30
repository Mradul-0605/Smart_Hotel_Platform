// src/utils/sms.js
const axios = require('axios');
const logger = require('./logger');

class SMSService {
    constructor() {
        this.provider = process.env.SMS_PROVIDER || 'twilio';
        this.senderId = process.env.SMS_SENDER_ID || 'HOTEL';
    }

    async sendOTP(phone, otp) {
    try {
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        let finalPhone;

        // ✅ If number is 10 digits, add +91 (India)
        if (cleanPhone.length === 10) {
            finalPhone = `+91${cleanPhone}`;
        } else if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) {
            finalPhone = `+91${cleanPhone.substring(2)}`;
        } else if (cleanPhone.startsWith('+')) {
            finalPhone = cleanPhone;
        } else {
            finalPhone = `+${cleanPhone}`;
        }

        logger.info(`📱 Sending OTP ${otp} to ${finalPhone}`);

        if (process.env.NODE_ENV === 'development') {
            logger.info(`🔑 Development OTP for ${finalPhone}: ${otp}`);
            return { success: true, message: 'OTP sent (dev mode)', otp };
        }

        switch (this.provider) {
            case 'twilio':
                return await this._sendTwilio(finalPhone, otp);
            case 'msg91':
                return await this._sendMSG91(finalPhone, otp);
            case 'aws_sns':
                return await this._sendAWS(finalPhone, otp);
            default:
                return { success: true, message: 'OTP sent', otp };
        }
    } catch (error) {
        logger.error('SMS send error:', error);
        if (process.env.NODE_ENV === 'development') {
            return { success: true, message: 'OTP sent (dev mode)', otp };
        }
        throw error;
    }
}

    async _sendTwilio(phone, otp) {
        try {
            const accountSid = process.env.TWILIO_ACCOUNT_SID;
            const authToken = process.env.TWILIO_AUTH_TOKEN;
            const fromNumber = process.env.TWILIO_FROM_NUMBER;

            if (!accountSid || !authToken || !fromNumber) {
                throw new Error('Twilio credentials not configured');
            }

            const client = require('twilio')(accountSid, authToken);
            await client.messages.create({
                body: `Your hotel verification code is: ${otp}. Valid for 5 minutes.`,
                from: fromNumber,
                to: phone
            });

            return { success: true, message: 'OTP sent via Twilio' };
        } catch (error) {
            logger.error('Twilio error:', error.message);
            throw error;
        }
    }

    async _sendMSG91(phone, otp) {
        try {
            const authKey = process.env.MSG91_AUTH_KEY;
            const templateId = process.env.MSG91_TEMPLATE_ID;

            if (!authKey || !templateId) {
                throw new Error('MSG91 credentials not configured');
            }

            const url = 'https://api.msg91.com/api/v5/flow/';
            await axios.post(url, {
                sender: this.senderId,
                mobiles: phone,
                template_id: templateId,
                variables: { OTP: otp }
            }, {
                headers: {
                    'authkey': authKey,
                    'Content-Type': 'application/json'
                }
            });

            return { success: true, message: 'OTP sent via MSG91' };
        } catch (error) {
            logger.error('MSG91 error:', error.message);
            throw error;
        }
    }

    async _sendAWS(phone, otp) {
        try {
            const AWS = require('aws-sdk');
            const sns = new AWS.SNS({
                region: process.env.AWS_REGION || 'us-east-1'
            });

            await sns.publish({
                Message: `Your hotel verification code is: ${otp}. Valid for 5 minutes.`,
                PhoneNumber: phone,
                MessageAttributes: {
                    'AWS.SNS.SMS.SenderID': {
                        DataType: 'String',
                        StringValue: this.senderId
                    }
                }
            }).promise();

            return { success: true, message: 'OTP sent via AWS SNS' };
        } catch (error) {
            logger.error('AWS SNS error:', error.message);
            throw error;
        }
    }
}

module.exports = new SMSService();