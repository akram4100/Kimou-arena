// src/lib/email.js - إرسال البريد الإلكتروني عبر EmailJS
// 💡 ستحتاج إلى حساب مجاني على EmailJS.com

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

/**
 * إرسال OTP عبر البريد الإلكتروني
 * @param {string} email - البريد الإلكتروني للمستلم
 * @param {string} otp - رمز OTP المكون من 6 أرقام
 * @param {string} name - اسم المستخدم (اختياري)
 */
export const sendOtpEmail = async (email, otp, name = '') => {
  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          to_email: email,
          to_name: name || email.split('@')[0],
          otp_code: otp,
          otp_expiry: '10',
          app_name: 'كيموارينا',
          app_logo: '🎱',
          current_year: new Date().getFullYear(),
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || 'فشل إرسال البريد');
    }

    return { success: true };
  } catch (error) {
    console.error('EmailJS error:', error);
    throw new Error('فشل إرسال رمز التحقق إلى البريد الإلكتروني');
  }
};

/**
 * إرسال بريد ترحيبي بعد التسجيل
 */
export const sendWelcomeEmail = async (email, name = '') => {
  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          to_email: email,
          to_name: name || email.split('@')[0],
          otp_code: 'WELCOME',
          otp_expiry: '-',
          app_name: 'كيموارينا',
          app_logo: '🎱',
          current_year: new Date().getFullYear(),
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || 'فشل إرسال البريد الترحيبي');
    }

    return { success: true };
  } catch (error) {
    console.error('Welcome email error:', error);
    // لا نمنع التسجيل إذا فشل البريد الترحيبي
    return { success: false };
  }
};