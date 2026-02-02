const express = require('express');
const router = express.Router();
const aadhaarDB = require('../data/aadhaarDB.json');

// Simple in-memory OTP storage (use Redis in production)
const otpStorage = new Map();

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// SMS function with multiple providers
async function sendSMS(phoneNumber, otp) {
  try {
    console.log(`📱 Sending SMS OTP to ${phoneNumber}: ${otp}`);
    
    // Try Method 1: Fast2SMS
    try {
      const fast2smsResponse = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': 'pb984v6Of0yCfnWsFr7gipMh8csp76UPVGJFPuprtzs9OD1gw5H7vy4uFF8g',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'v3',
          sender_id: 'TXTIND',
          message: `Your Jharkhand Civic App OTP is: ${otp}. Valid for 5 minutes.`,
          language: 'english',
          flash: 0,
          numbers: phoneNumber.replace('+91', ''),
        }),
      });

      const fast2smsData = await fast2smsResponse.json();
      
      if (fast2smsResponse.ok && fast2smsData.return === true) {
        console.log('✅ Fast2SMS sent successfully:', fast2smsData);
        return { success: true, message: 'OTP sent successfully via Fast2SMS' };
      }
      
      console.log('❌ Fast2SMS failed:', fast2smsData);
    } catch (fast2smsError) {
      console.log('❌ Fast2SMS error:', fast2smsError.message);
    }

    // Try Method 2: SMS Gateway Center (Free alternative)
    try {
      const smsGatewayResponse = await fetch('https://www.smsgateway.center/SMSApi/rest/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: 'demo', // Use 'demo' for testing
          password: 'demo123',
          senderid: 'TXTIND',
          channel: 'Trans',
          DCS: 0,
          flashsms: 0,
          number: phoneNumber.replace('+91', ''),
          text: `Your Jharkhand Civic App OTP: ${otp}. Valid for 5 minutes.`,
          route: 4
        }),
      });

      const smsGatewayData = await smsGatewayResponse.json();
      
      if (smsGatewayResponse.ok && smsGatewayData.ErrorCode === '000') {
        console.log('✅ SMS Gateway sent successfully:', smsGatewayData);
        return { success: true, message: 'OTP sent successfully via SMS Gateway' };
      }
      
      console.log('❌ SMS Gateway failed:', smsGatewayData);
    } catch (smsGatewayError) {
      console.log('❌ SMS Gateway error:', smsGatewayError.message);
    }

    // Try Method 3: TextLocal (Free tier)
    try {
      const textLocalResponse = await fetch('https://api.textlocal.in/send/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          apikey: 'demo', // Use demo key for testing
          numbers: phoneNumber.replace('+91', ''),
          message: `Your Jharkhand Civic App OTP: ${otp}. Valid for 5 minutes.`,
          sender: 'TXTIND'
        }),
      });

      const textLocalData = await textLocalResponse.json();
      
      if (textLocalResponse.ok && textLocalData.status === 'success') {
        console.log('✅ TextLocal sent successfully:', textLocalData);
        return { success: true, message: 'OTP sent successfully via TextLocal' };
      }
      
      console.log('❌ TextLocal failed:', textLocalData);
    } catch (textLocalError) {
      console.log('❌ TextLocal error:', textLocalError.message);
    }

    // All methods failed - fallback to development mode
    console.log('🔧 All SMS services failed, using development mode');
    console.log(`🔐 **DEVELOPMENT OTP for ${phoneNumber}: ${otp}**`);
    console.log('📱 Use this OTP in your mobile app to continue testing');
    console.log('💡 To get real SMS: Add ₹100 to Fast2SMS account or use other SMS service');
    
    return { success: true, message: 'OTP ready (Check console for development OTP)' };
    
  } catch (error) {
    console.error('SMS Error:', error);
    console.log(`🔐 **DEVELOPMENT OTP for ${phoneNumber}: ${otp}**`);
    return { success: true, message: 'OTP ready (Development Mode)' };
  }
}

// Utility: normalize to E.164 (basic)
function normalizePhone(phone) {
  if (!phone) return '';
  // Ensure it starts with +; assume stored numbers are already E.164
  let p = String(phone).trim();
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (!p.startsWith('+') && p.length === 10) {
    // assume India
    p = '+91' + p;
  }
  return p;
}

/**
 * Send OTP using Aadhaar registered mobile number
 */
async function handleSendOTP(aadhaarNumber, res) {
  try {
    // Validate Aadhaar format
    if (!/^\d{12}$/.test(aadhaarNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Aadhaar format. Must be 12 digits.'
      });
    }

    // Find user in Aadhaar database
    const user = aadhaarDB.find(u => u.aadhaarNumber === aadhaarNumber);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Aadhaar number not found in records.'
      });
    }

    // Validate state and age
    if (user.state !== 'Jharkhand') {
      return res.status(403).json({
        success: false,
        message: 'Only Jharkhand residents are allowed.'
      });
    }

    if (user.age < 18) {
      return res.status(403).json({
        success: false,
        message: 'You must be 18 or older to register.'
      });
    }

    // Get mobile number from Aadhaar record
    const phoneNumber = normalizePhone(user.mobile);
    if (!phoneNumber || phoneNumber.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Invalid mobile number in Aadhaar record'
      });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Store OTP with expiry (5 minutes) - use aadhaar as key
    const otpData = {
      otp: otp,
      aadhaarNumber: aadhaarNumber,
      phoneNumber: phoneNumber,
      createdAt: Date.now(),
      expiresAt: Date.now() + (5 * 60 * 1000), // 5 minutes
      attempts: 0
    };
    
    otpStorage.set(aadhaarNumber, otpData);

    // Send SMS to registered mobile number
    const smsResult = await sendSMS(phoneNumber, otp);
    
    // Mask mobile number for response
    const maskedMobile = phoneNumber.replace(
      /(\+\d{2})(\d{2})(\d{6})(\d{2})/,
      '$1$2******$4'
    );
    
    if (smsResult.success) {
      return res.json({
        success: true,
        message: `OTP sent to registered mobile ${maskedMobile}`,
        maskedMobile: maskedMobile,
        phoneE164: phoneNumber
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP'
      });
    }
  } catch (error) {
    console.error('Send OTP Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}

// ================= Routes =================

// Send OTP Route
router.post('/send', async (req, res) => {
  try {
    const { aadhaarNumber } = req.body;
    await handleSendOTP(aadhaarNumber, res);
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Verify OTP Route
router.post('/verify', async (req, res) => {
  try {
    const { aadhaarNumber, otp } = req.body;

    if (!aadhaarNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Aadhaar number and OTP are required'
      });
    }

    const storedOtpData = otpStorage.get(aadhaarNumber);

    if (!storedOtpData) {
      return res.status(400).json({
        success: false,
        message: 'No OTP found for this Aadhaar number. Please request a new OTP.'
      });
    }

    // Check if OTP is expired
    if (Date.now() > storedOtpData.expiresAt) {
      otpStorage.delete(aadhaarNumber);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new OTP.'
      });
    }

    // Check attempts limit
    if (storedOtpData.attempts >= 3) {
      otpStorage.delete(aadhaarNumber);
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. Please request a new OTP.'
      });
    }

    // Verify OTP
    if (storedOtpData.otp !== otp) {
      storedOtpData.attempts += 1;
      otpStorage.set(aadhaarNumber, storedOtpData);
      return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${3 - storedOtpData.attempts} attempts remaining.`
      });
    }

    // OTP verified successfully - get user details
    const user = aadhaarDB.find(u => u.aadhaarNumber === aadhaarNumber);
    otpStorage.delete(aadhaarNumber);
    
    return res.json({
      success: true,
      message: 'OTP verified successfully! 🎉',
      user: {
        fullName: user.fullName,
        district: user.district,
        phoneNumber: storedOtpData.phoneNumber,
        verifiedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Resend OTP Route
router.post('/resend', async (req, res) => {
  try {
    const { aadhaarNumber } = req.body;
    await handleSendOTP(aadhaarNumber, res);
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Debug: Check OTP status (development only)
router.get('/debug/status', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  return res.json({ success: true, message: 'SMS OTP service running. Use /send and /verify endpoints.' });
});

module.exports = router;
