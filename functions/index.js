import functions from 'firebase-functions';
import admin from 'firebase-admin';

// تهيئة Firebase Admin
let adminInitialized = false;

function initFirebaseAdmin() {
  if (adminInitialized) return true;
  
  try {
    // استخدام credentials من Firebase config
    const projectId = functions.config().firebase?.project_id || process.env.FIREBASE_PROJECT_ID;
    const clientEmail = functions.config().firebase?.client_email || process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = (functions.config().firebase?.private_key || process.env.FIREBASE_PRIVATE_KEY)?.replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
      console.error('❌ Firebase credentials missing');
      return false;
    }

    const serviceAccount = {
      projectId,
      clientEmail,
      privateKey,
    };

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

// دالة إرسال البريد عبر EmailJS
async function sendResetEmailViaEmailJS(email, resetLink) {
  const EMAILJS_SERVICE_ID = process.env.EMAILJS_SERVICE_ID;
  const EMAILJS_TEMPLATE_ID = process.env.EMAILJS_TEMPLATE_ID;
  const EMAILJS_PUBLIC_KEY = process.env.EMAILJS_PUBLIC_KEY;

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    console.error('❌ EmailJS config missing');
    return { success: false, error: 'EmailJS not configured' };
  }

  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: email,
        reset_link: resetLink,
        app_name: 'كيموارينا',
        app_logo: '🎱',
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('❌ EmailJS error:', errorText);
    return { success: false, error: errorText };
  }

  return { success: true };
}

export const sendResetEmail = functions.https.onRequest(async (req, res) => {
  // CORS headers
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { email, returnUrl } = req.body || {};

    if (!email) {
      return res.status(400).json({ success: false, error: 'البريد الإلكتروني مطلوب' });
    }

    // التحقق من صحة البريد الإلكتروني
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: 'بريد إلكتروني غير صالح' });
    }

    console.log(`🔐 Reset request for: ${email}`);

    // تهيئة Firebase Admin
    if (!initFirebaseAdmin()) {
      return res.status(500).json({ success: false, error: 'خطأ في تهيئة الخادم' });
    }

    // توليد رابط إعادة التعيين
    const actionCodeSettings = {
      url: returnUrl || 'https://kimouarena.com/reset-password',
      handleCodeInApp: false,
    };

    let resetLink;
    try {
      resetLink = await admin.auth().generatePasswordResetLink(email, actionCodeSettings);
      console.log('✅ Reset link generated');
    } catch (authError) {
      console.error('❌ Auth error:', authError.code, authError.message);
      
      if (authError.code === 'auth/user-not-found') {
        return res.status(404).json({ success: false, error: 'لا يوجد حساب بهذا البريد' });
      }
      if (authError.code === 'auth/invalid-email') {
        return res.status(400).json({ success: false, error: 'بريد إلكتروني غير صالح' });
      }
      
      return res.status(500).json({ success: false, error: 'فشل في إنشاء رابط إعادة التعيين' });
    }

    // إرسال البريد عبر EmailJS
    const emailResult = await sendResetEmailViaEmailJS(email, resetLink);

    if (!emailResult.success) {
      return res.status(500).json({ success: false, error: emailResult.error });
    }

    console.log(`✅ Email sent to: ${email}`);

    return res.status(200).json({
      success: true,
      message: 'تم إرسال رابط إعادة التعيين',
    });
  } catch (error) {
    console.error('❌ Function error:', error.message, error.stack);
    return res.status(500).json({ success: false, error: 'حدث خطأ في الخادم' });
  }
});
