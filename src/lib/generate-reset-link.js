// lib/generate-reset-link.js
import admin from 'firebase-admin';

// تهيئة Firebase Admin SDK (مرة واحدة فقط عند أول استخدام)
let isInitialized = false;

function initializeFirebaseAdmin() {
  if (isInitialized) return true;

  try {
    let credential;
    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      credential = admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      });
    } else {
      credential = admin.credential.applicationDefault();
    }

    admin.initializeApp({ credential });

    isInitialized = true;
    console.log('✅ Firebase Admin SDK initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Firebase Admin initialization error:', error.message);
    return false;
  }
}

/**
 * توليد رابط إعادة تعيين كلمة السر للمستخدم
 * @param {string} email - البريد الإلكتروني للمستخدم
 * @param {string} returnUrl - رابط العودة بعد إعادة التعيين (مثل: https://example.com/reset-password)
 * @returns {Promise<{success: boolean, resetLink?: string, error?: string, code?: string}>}
 */
async function generatePasswordResetLink(email, returnUrl) {
  // التأكد من تهيئة Firebase Admin
  if (!initializeFirebaseAdmin()) {
    return {
      success: false,
      error:
        'Firebase Admin SDK not properly configured. Please check environment variables.',
    };
  }

  // التحقق من صحة البريد الإلكتروني
  if (!email || typeof email !== 'string') {
    return {
      success: false,
      error: 'Invalid email address provided',
    };
  }

  // تنظيف البريد الإلكتروني
  const cleanEmail = email.trim().toLowerCase();

  // التحقق من وجود returnUrl
  const baseUrl =
    returnUrl ||
    `${process.env.APP_URL || 'http://localhost:3000'}/reset-password`;

  try {
    console.log(`🔐 Generating reset link for: ${cleanEmail}`);

    // إعدادات رابط الإجراء
    const actionCodeSettings = {
      url: baseUrl,
      handleCodeInApp: false, // false = فتح في المتصفح مباشرة
      // iOS و Android settings (اختيارية)
      // iOS: { bundleId: 'com.kimouarena.app' },
      // android: { packageName: 'com.kimouarena.app', installApp: false }
    };

    // توليد رابط إعادة التعيين
    const resetLink = await admin
      .auth()
      .generatePasswordResetLink(cleanEmail, actionCodeSettings);

    console.log(`✅ Reset link generated successfully for: ${cleanEmail}`);

    // استخراج oobCode من الرابط (للتتبع)
    const oobCodeMatch = resetLink.match(/oobCode=([^&]+)/);
    const oobCode = oobCodeMatch ? oobCodeMatch[1] : null;

    return {
      success: true,
      resetLink: resetLink,
      code: oobCode,
      email: cleanEmail,
    };
  } catch (error) {
    console.error('❌ Generate reset link error:', error.code, error.message);

    // معالجة أخطاء Firebase المحددة
    switch (error.code) {
      case 'auth/user-not-found':
        return {
          success: false,
          error: 'لم يتم العثور على مستخدم مسجل بهذا البريد الإلكتروني',
          code: 'user-not-found',
        };
      case 'auth/invalid-email':
        return {
          success: false,
          error: 'صيغة البريد الإلكتروني غير صالحة',
          code: 'invalid-email',
        };
      case 'auth/too-many-requests':
        return {
          success: false,
          error: 'تم تجاوز عدد المحاولات المسموح بها. يرجى المحاولة لاحقاً',
          code: 'too-many-requests',
        };
      default:
        return {
          success: false,
          error: `حدث خطأ أثناء إنشاء رابط إعادة التعيين: ${error.message}`,
          code: error.code || 'unknown',
        };
    }
  }
}

/**
 * التحقق من صحة رابط إعادة التعيين (بدون تنفيذه)
 * @param {string} oobCode - رمز إجراء إعادة التعيين
 * @returns {Promise<{success: boolean, email?: string, error?: string}>}
 */
async function verifyResetCode(oobCode) {
  if (!initializeFirebaseAdmin()) {
    return { success: false, error: 'Firebase Admin not initialized' };
  }

  try {
    const email = await admin.auth().verifyPasswordResetCode(oobCode);
    return { success: true, email };
  } catch (error) {
    console.error('Verify code error:', error.message);

    if (error.code === 'auth/expired-action-code') {
      return { success: false, error: 'انتهت صلاحية الرابط' };
    } else if (error.code === 'auth/invalid-action-code') {
      return { success: false, error: 'رابط غير صالح' };
    }

    return { success: false, error: error.message };
  }
}

/**
 * الحصول على معلومات المستخدم من البريد الإلكتروني
 * @param {string} email
 * @returns {Promise<{exists: boolean, uid?: string, displayName?: string}>}
 */
async function getUserInfoByEmail(email) {
  if (!initializeFirebaseAdmin()) {
    return { exists: false, error: 'Firebase Admin not initialized' };
  }

  try {
    const userRecord = await admin.auth().getUserByEmail(email);
    return {
      exists: true,
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      emailVerified: userRecord.emailVerified,
    };
  } catch (error) {
    if (error.code === 'auth/user-not-found') {
      return { exists: false };
    }
    return { exists: false, error: error.message };
  }
}

export {
  generatePasswordResetLink,
  verifyResetCode,
  getUserInfoByEmail,
  initializeFirebaseAdmin,
};
