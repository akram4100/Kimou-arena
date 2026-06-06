// src/lib/firebase.js
// يستورد من config.js المركزي لتجنب تكرار تهيئة Firebase
import {
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  sendEmailVerification,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';

// تكوين Google Provider
googleProvider.setCustomParameters({
  prompt: 'select_account',
});
googleProvider.addScope('email');
googleProvider.addScope('profile');

// الحفاظ على الجلسة
setPersistence(auth, browserLocalPersistence)
  .then(() => {
    console.log('✅ Firebase persistence set to local');
  })
  .catch((error) => {
    console.error('❌ Error setting persistence:', error);
  });

export { auth, googleProvider };

// ==================== دوال إعادة تعيين كلمة السر ====================

/**
 * إرسال رابط إعادة تعيين كلمة السر إلى البريد الإلكتروني
 * @param {string} email - البريد الإلكتروني للمستخدم
 */
export const resetPassword = (email) => {
  const actionCodeSettings = {
    url: `${window.location.origin}/dashboard`,
    handleCodeInApp: false,
  };
  return sendPasswordResetEmail(auth, email, actionCodeSettings);
};

// ==================== دوال تأكيد البريد الإلكتروني ====================

/**
 * إرسال رابط تأكيد البريد الإلكتروني
 */
export const sendEmailVerificationLink = async () => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { success: false, message: 'يجب تسجيل الدخول أولاً' };
    }
    await sendEmailVerification(user);
    return { success: true, message: 'تم إرسال رابط تأكيد البريد الإلكتروني' };
  } catch (error) {
    console.error('Send email verification error:', error);
    return { success: false, message: error.message };
  }
};

// ==================== دوال تحديث الملف الشخصي ====================

/**
 * تحديث اسم المستخدم
 * @param {string} displayName - الاسم الجديد
 */
export const updateUserProfile = async (displayName) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { success: false, message: 'يجب تسجيل الدخول أولاً' };
    }
    await updateProfile(user, { displayName });
    return { success: true, message: 'تم تحديث الاسم بنجاح' };
  } catch (error) {
    console.error('Update profile error:', error);
    return { success: false, message: error.message };
  }
};

/**
 * تحديث كلمة السر (للمستخدم المسجل دخوله)
 * @param {string} newPassword - كلمة السر الجديدة
 */
export const changePassword = async (newPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { success: false, message: 'يجب تسجيل الدخول أولاً' };
    }
    await updatePassword(user, newPassword);
    return { success: true, message: 'تم تغيير كلمة السر بنجاح' };
  } catch (error) {
    console.error('Change password error:', error);
    let message = 'حدث خطأ أثناء تغيير كلمة السر';

    switch (error.code) {
      case 'auth/weak-password':
        message = 'كلمة السر ضعيفة. يجب أن تكون 6 أحرف على الأقل';
        break;
      case 'auth/requires-recent-login':
        message = 'لأسباب أمنية، يرجى تسجيل الدخول مرة أخرى ثم المحاولة';
        break;
      default:
        message = error.message;
    }

    return { success: false, message };
  }
};

// ==================== دوال تسجيل الخروج ====================

/**
 * تسجيل الخروج من التطبيق
 */
export const signOutUser = async () => {
  try {
    await auth.signOut();
    // مسح sessionStorage بالكامل
    sessionStorage.clear();
    return { success: true };
  } catch (error) {
    console.error('Sign out error:', error);
    return { success: false, message: error.message };
  }
};

// ==================== التحقق من الجلسة الحالية ====================

/**
 * الحصول على المستخدم الحالي
 */
export const getCurrentUser = () => {
  return auth.currentUser;
};

/**
 * التحقق من وجود جلسة نشطة
 */
export const isAuthenticated = () => {
  return !!auth.currentUser;
};

// تصدير auth للاستخدام المباشر
export default auth;
