// netlify/functions/send-reset-email.js
const admin = require('firebase-admin');

// تهيئة Firebase Admin
let adminInitialized = false;

function initFirebaseAdmin() {
  if (adminInitialized) return true;

  try {
    // استخدام متغيرات البيئة من Netlify
    const serviceAccount = {
      project_id: process.env.FIREBASE_PROJECT_ID,
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    };

    if (
      !serviceAccount.project_id ||
      !serviceAccount.client_email ||
      !serviceAccount.private_key
    ) {
      console.error('❌ Firebase credentials missing');
      return false;
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    adminInitialized = true;
    console.log('✅ Firebase Admin initialized');
    return true;
  } catch (error) {
    console.error('❌ Firebase init error:', error.message);
    return false;
  }
}

// دالة إرسال البريد عبر Brevo (Sendinblue)
async function sendResetEmailViaBrevo(email, resetLink, gamertag) {
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const BREVO_SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL;

  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    console.error('❌ Brevo config missing');
    return { success: false, error: 'Email service not configured' };
  }

  // قالب HTML مخصص
  const htmlContent = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>إعادة تعيين كلمة السر - كيموارينا</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      margin: 0;
      padding: 0;
      background-color: #0a0c14;
      font-family: 'Cairo','Segoe UI', sans-serif;
    }
    
    .email-container {
      max-width: 520px;
      margin: 0 auto;
      background: linear-gradient(135deg, #0a0c14 0%, #0f1320 100%);
      padding: 40px 24px;
    }
    
    .email-card {
      background: rgba(15, 20, 35, 0.98);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(245, 197, 24, 0.25);
      border-radius: 32px;
      padding: 40px 32px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    
    .header {
      text-align: center;
      margin-bottom: 32px;
    }
    
    .logo-icon {
      width: 70px;
      height: 70px;
      background: linear-gradient(145deg, #f5c518, #c9960c);
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      font-size: 38px;
    }
    
    .logo-img {
      width: 70px;
      height: 70px;
      border-radius: 24px;
      object-fit: cover;
    }
    
    .header h1 {
      font-size: 24px;
      font-weight: 800;
      color: #f5c518;
      margin-bottom: 4px;
    }
    
    .header p {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.5);
    }
    
    .lock-icon {
      text-align: center;
      margin-bottom: 24px;
    }
    
    .lock-circle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 80px;
      height: 80px;
      background: rgba(245, 197, 24, 0.08);
      border: 1px solid rgba(245, 197, 24, 0.25);
      border-radius: 50%;
    }
    
    .lock-circle span {
      font-size: 40px;
    }
    
    .content {
      text-align: center;
      margin-bottom: 32px;
    }
    
    .greeting {
      font-size: 20px;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 12px;
    }
    
    .message {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.6);
      line-height: 1.6;
    }
    
    .message strong {
      color: #f5c518;
    }
    
    .reset-button {
      display: inline-block;
      background: linear-gradient(135deg, #f5c518, #c9960c);
      border: none;
      border-radius: 60px;
      padding: 14px 32px;
      color: #000;
      font-size: 15px;
      font-weight: 800;
      text-decoration: none;
      text-align: center;
      margin-bottom: 24px;
      transition: all 0.2s;
    }
    
    .reset-button:hover {
      transform: translateY(-2px);
      opacity: 0.95;
    }
    
    .info-box {
      background: rgba(255, 255, 255, 0.03);
      border-radius: 20px;
      padding: 16px;
      margin-bottom: 24px;
    }
   
    .info-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.5);
      margin-bottom: 8px;
    }
    
    .info-row:last-child {
      margin-bottom: 0;
    }
    
    .badge {
      background: rgba(245, 197, 24, 0.12);
      padding: 4px 12px;
      border-radius: 30px;
      color: #f5c518;
      font-size: 11px;
      font-weight: 600;
    }
    
    .security-note {
      background: rgba(239, 68, 68, 0.06);
      border-radius: 16px;
      padding: 14px;
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    
    .security-note .note-icon {
      font-size: 22px;
    }
    
    .security-note .note-text {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.5);
      line-height: 1.4;
      flex: 1;
    }
    
    .security-note .note-text strong {
      color: #f5c518;
    }
    
    .footer {
      text-align: center;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }
    
    .footer p {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.3);
      margin-bottom: 8px;
    }
    
    .social-icons {
      display: flex;
      justify-content: center;
      gap: 16px;
      margin-bottom: 12px;
    }
    
    .social-icons span {
      font-size: 18px;
      opacity: 0.5;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="email-card">
      <div class="header">
        <div class="logo-icon">🎱</div>
        <h1>كيموارينا</h1>
        <p>منصة البلياردو العربية</p>
      </div>
      
      <div class="lock-icon">
        <div class="lock-circle">
          <span>🔐</span>
        </div>
      </div>
      
      <div class="content">
        <div class="greeting">مرحباً ${gamertag || 'صديقي'}،</div>
        <div class="message">
          لقد تلقينا طلباً لإعادة تعيين كلمة السر<br>
          لحسابك في <strong>كيموارينا</strong>
        </div>
      </div>
      
      <div style="text-align: center;">
        <a href="${resetLink}" class="reset-button">
          🔑 تعيين كلمة سر جديدة
        </a>
      </div>
      
      <div class="info-box">
        <div class="info-row">
          <span>⏰</span>
          <span>الرابط صالح لمدة</span>
          <span class="badge">ساعة واحدة فقط</span>
        </div>
        <div class="info-row">
          <span>🔗</span>
          <span>سيتم فتح صفحة آمنة لتغيير كلمة السر</span>
        </div>
      </div>
      
      <div class="security-note">
        <div class="note-icon">🛡️</div>
        <div class="note-text">
          <strong>تنبيه أماني</strong> · إذا لم تطلب إعادة التعيين، يرجى تجاهل هذا البريد
        </div>
      </div>
      
      <div class="footer">
        <div class="social-icons">
          <span>🎱</span>
          <span>🏆</span>
          <span>🎯</span>
        </div>
        <p>© ${new Date().getFullYear()} كيموارينا - جميع الحقوق محفوظة</p>
        <p style="font-size: 10px;">هذا البريد تلقائي، يرجى عدم الرد عليه</p>
        <p style="font-size: 10px;">مرسل إلى: ${email}</p>
      </div>
    </div>
  </div>
</body>
</html>`;

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: {
          name: 'كيموارينا',
          email: BREVO_SENDER_EMAIL,
        },
        to: [
          {
            email: email,
            name: gamertag || email.split('@')[0],
          },
        ],
        subject: '🔐 إعادة تعيين كلمة السر - كيموارينا',
        htmlContent: htmlContent,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Brevo error:', errorText);
      return { success: false, error: 'فشل إرسال البريد' };
    }

    const data = await response.json();
    console.log('✅ Email sent via Brevo:', data);
    return { success: true, messageId: data.messageId };
  } catch (error) {
    console.error('❌ Brevo send error:', error.message);
    return { success: false, error: 'خطأ في إرسال البريد' };
  }
}

exports.handler = async (event, context) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  // Handle OPTIONS (CORS preflight)
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    // Parse request body
    let body;
    try {
      body = JSON.parse(event.body);
    } catch {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: 'Invalid JSON' }),
      };
    }

    const { email, returnUrl } = body;

    if (!email) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: 'البريد مطلوب' }),
      };
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: 'بريد غير صالح' }),
      };
    }

    console.log(`🔐 Reset request for: ${email}`);

    // Initialize Firebase Admin
    if (!initFirebaseAdmin()) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: 'خطأ في تهيئة الخادم' }),
      };
    }

    // Generate reset link
    const actionCodeSettings = {
      url: returnUrl || 'https://kimouarena.com/reset-password',
      handleCodeInApp: false,
    };

    let resetLink;
    try {
      resetLink = await admin
        .auth()
        .generatePasswordResetLink(email, actionCodeSettings);
      console.log('✅ Reset link generated');
    } catch (authError) {
      console.error('❌ Auth error:', authError.code, authError.message);

      if (authError.code === 'auth/user-not-found') {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'لا يوجد حساب بهذا البريد',
          }),
        };
      }
      if (authError.code === 'auth/invalid-email') {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            success: false,
            error: 'بريد إلكتروني غير صالح',
          }),
        };
      }

      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'فشل في إنشاء رابط إعادة التعيين',
        }),
      };
    }

    // Get gamertag from email
    const gamertag = email.split('@')[0];

    // Send email via Brevo
    const emailResult = await sendResetEmailViaBrevo(
      email,
      resetLink,
      gamertag,
    );

    if (!emailResult.success) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: emailResult.error }),
      };
    }

    console.log(`✅ Email sent to: ${email}`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني',
      }),
    };
  } catch (error) {
    console.error('❌ Function error:', error.message, error.stack);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: 'حدث خطأ في الخادم' }),
    };
  }
};
