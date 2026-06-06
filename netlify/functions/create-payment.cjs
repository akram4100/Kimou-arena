// netlify/functions/create-payment.js
const crypto = require('crypto');

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method not allowed' }),
    };
  }

  try {
    const { amount, userId, success_url, cancel_url } = JSON.parse(
      event.body || '{}',
    );

    if (!amount || amount <= 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: 'Invalid amount' }),
      };
    }

    let MERCHANT_ID = (process.env.CRYPTOMUS_MERCHANT_ID || '').trim();
    let API_KEY = (process.env.CRYPTOMUS_API_KEY || '').trim();

    // Fallback: try reading from root .env via dotenv
    if (!MERCHANT_ID || !API_KEY) {
      try {
        const fs = require('fs');
        const path = require('path');
        const paths = [
          path.resolve(__dirname, '../../.env'),
          path.resolve(process.cwd(), '.env'),
          path.resolve(__dirname, '../.env'),
          path.resolve(__dirname, '.env'),
        ];
        for (const envPath of paths) {
          if (fs.existsSync(envPath)) {
            const envContent = fs.readFileSync(envPath, 'utf8');
            const lines = envContent.split('\n');
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith('#')) continue;
              const [key, ...vals] = trimmed.split('=');
              const val = vals.join('=').trim();
              if (key.trim() === 'CRYPTOMUS_MERCHANT_ID' && val)
                MERCHANT_ID = val;
              if (key.trim() === 'CRYPTOMUS_API_KEY' && val) API_KEY = val;
            }
            if (MERCHANT_ID && API_KEY) break;
          }
        }
      } catch (e) {
        console.error('Failed to read .env:', e.message);
      }
    }

    if (!MERCHANT_ID || !API_KEY) {
      console.error(
        '❌ Cryptomus credentials missing. MERCHANT_ID:',
        !!MERCHANT_ID,
        'API_KEY:',
        !!API_KEY,
      );
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Payment not configured',
        }),
      };
    }

    // Fee strategy: add Cryptomus fee (e.g. 4%) so developer gets the clean amount
    const finalAmount = (amount * 1.04).toFixed(2).toString();

    // Unique order_id
    const order_id = `kimou-${userId || 'anon'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payload = {
      amount: finalAmount,
      currency: 'USD',
      order_id,
      // تفعيل دفع الفيزا كارد عبر P2P + الكريبتو
      payment_method: 'all',
      is_refundable: true,
      url_return:
        cancel_url || 'https://kimouarena.netlify.app/support?closed=true',
      url_success:
        success_url || 'https://kimouarena.netlify.app/support?success=true',
      available_payment_methods: [
        'visa',
        'mastercard',
        'usdt',
        'btc',
        'eth',
        'trx',
      ],
      discount_percent: 0,
      additional_fields: JSON.stringify({
        customer: userId || 'anon',
      }),
    };

    // Sign: md5(base64_encode(payload) + API_KEY)
    const jsonPayload = JSON.stringify(payload);
    const base64Payload = Buffer.from(jsonPayload).toString('base64');
    const sign = crypto
      .createHash('md5')
      .update(base64Payload + API_KEY)
      .digest('hex');

    console.log('🔐 Cryptomus payload:', jsonPayload);
    console.log('🔐 Cryptomus sign:', sign);

    const response = await fetch('https://api.cryptomus.com/v1/payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        merchant: MERCHANT_ID,
        sign,
      },
      body: jsonPayload,
    });

    const data = await response.json();

    if (!response.ok || data.state !== 0) {
      console.error('❌ Cryptomus error:', JSON.stringify(data));
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: data.message || 'Cryptomus payment failed',
        }),
      };
    }

    console.log('✅ Cryptomus payment created:', data.result?.uuid);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        url: data.result.url,
      }),
    };
  } catch (err) {
    console.error('❌ Create payment error:', err.message);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: err.message }),
    };
  }
};
