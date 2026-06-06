// lib/send-reset-email.js
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';

/**
 * إرسال بريد إعادة تعيين كلمة السر باستخدام Firebase Auth
 * Firebase يوليد الرابط الآمن و يرسل البريع
 * @param {string} userEmail - البريد الإلكتروني للمستخدم
 * @param {string} returnUrl - رابط العودة بعد إعادة التعيين
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function sendResetEmailViaEmailJS(userEmail, returnUrl) {
  try {
    console.log(`🔐 Reset request for: ${userEmail}`);

    // تخصيص إعدادات البريد من Firebase
    const actionCodeSettings = {
      url: returnUrl || `${window.location.origin}/reset-password`,
      handleCodeInApp: false,
    };

    // استخدام Firebase Auth لإرسال بريد إعادة التعيين
    await sendPasswordResetEmail(auth, userEmail, actionCodeSettings);

    console.log(`✅ Reset email sent via Firebase Auth to: ${userEmail}`);

    return {
      success: true,
      message: 'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني',
    };
  } catch (error) {
    console.error('❌ Reset email error:', error.code, error.message);

    let errorMessage = 'حدث خطأ في إرسال البريد';

    // معالجة رسائل الخطأ من Firebase
    switch (error.code) {
      case 'auth/invalid-email':
        errorMessage = '❌ البريد الإلكتروني غير صالح';
        break;
      case 'auth/user-not-found':
        errorMessage = '❌ لا يوجد حساب بهذا البريد الإلكتروني';
        break;
      case 'auth/too-many-requests':
        errorMessage = '❌ حاولت كثيراً، حاول لاحقاً';
        break;
      case 'auth/operation-not-allowed':
        errorMessage = '❌ هذه الميزة معطلة حالياً';
        break;
      default:
        errorMessage = error.message || 'حدث خطأ في إرسال البريد';
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * إرسال بريد اختباري للتحقق من إعدادات Firebase
 * @param {string} testEmail - البريد الإلكتروني للاختبار
 */
export async function sendTestEmail(testEmail) {
  return await sendResetEmailViaEmailJS(
    testEmail,
    `${window.location.origin}/reset-password`,
  );
}
