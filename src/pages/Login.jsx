// src/pages/Login.jsx
import React, { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { supabase, getUserByGamertag } from '../lib/supabase';
import { sendResetEmailViaEmailJS } from '../lib/send-reset-email';
import backgroundImage from '../assets/kimouarena-bg.png';
import '../styles/Login.css';

// مكون منفصل لنافذة استعادة كلمة السر
const ResetPasswordDialog = ({
  show,
  onClose,
  resetEmail,
  setResetEmail,
  resetError,
  setResetError,
  resetLoading,
  resetSuccess,
  onSendReset,
}) => {
  if (!show) return null;

  const handleInputChange = (e) => {
    setResetEmail(e.target.value);
    if (resetError) setResetError('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !resetLoading && !resetSuccess) {
      onSendReset();
    }
  };

  return (
    <div
      className="reset-modal-overlay"
      onClick={() => !resetLoading && onClose()}
    >
      <div className="reset-modal" onClick={(e) => e.stopPropagation()}>
        {!resetSuccess ? (
          <>
            <button
              className="reset-modal-close"
              onClick={() => !resetLoading && onClose()}
              disabled={resetLoading}
            >
              ✕
            </button>

            <div className="reset-modal-header">
              <div className="reset-modal-icon">🔐</div>
              <h2>استعادة كلمة السر</h2>
              <p>
                أدخل بريدك الإلكتروني وسنرسل لك رابط آمن لإعادة تعيين كلمة السر
              </p>
            </div>

            {resetError && (
              <div className="reset-modal-error">
                <span className="error-icon">⚠️</span>
                <span>{resetError}</span>
              </div>
            )}

            <div className="reset-modal-form">
              <div className="reset-form-group">
                <label htmlFor="reset-email">البريد الإلكتروني</label>
                <div className="reset-input-wrapper">
                  <span className="reset-input-icon">📧</span>
                  <input
                    id="reset-email"
                    type="email"
                    placeholder="أدخل بريدك الإلكتروني"
                    value={resetEmail}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    disabled={resetLoading}
                    autoFocus
                  />
                </div>
              </div>

              <div className="reset-modal-actions">
                <button
                  className="reset-btn-secondary"
                  onClick={() => onClose()}
                  disabled={resetLoading}
                >
                  إلغاء
                </button>
                <button
                  className="reset-btn-primary"
                  onClick={onSendReset}
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <>
                      <span className="spinner-icon">⏳</span> جاري الإرسال...
                    </>
                  ) : (
                    <>
                      <span>🔑</span> إرسال رابط الاستعادة
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="reset-modal-success">
            <div className="success-icon">✅</div>
            <h2>تم الإرسال بنجاح!</h2>
            <p className="success-desc">تحقق من بريدك الإلكتروني</p>
            <p className="success-email">{resetEmail}</p>
            <p className="success-note">
              سيصل إليك رابط آمن لإعادة تعيين كلمة السر. حسناً | تحقق من مجلد
              البريد العشوائي إذا لم تجد الرسالة
            </p>
            <button className="reset-btn-primary" onClick={() => onClose()}>
              ✓ فهمت
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const Login = ({ setUserRole, setUserData }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    gamertag: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const getRedirectPath = (role) => {
    if (role === 'owner') return '/owner-dashboard';
    if (role === 'admin') return '/admin-dashboard';
    return '/dashboard';
  };

  const applyUserSession = (role, user) => {
    const basedRole = role || 'user';
    sessionStorage.setItem('userRole', basedRole);
    if (setUserRole) setUserRole(basedRole);

    if (user) {
      const userName = user.name || user.displayName || '';
      const userAvatar = user.avatar || user.photoURL || '';
      setUserData?.({
        name: userName,
        gamertag: user.gamertag || formData.gamertag || '',
        avatar: userAvatar,
        level: user.level || '',
      });
      sessionStorage.setItem('userName', userName);
      if (userAvatar) sessionStorage.setItem('userAvatar', userAvatar);
    }
  };

  // حالات Reset Password
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  // تحميل المعرف المحفوظ
  React.useEffect(() => {
    const savedGamertag = localStorage.getItem('rememberedGamertag');
    if (savedGamertag) {
      setFormData((prev) => ({ ...prev, gamertag: savedGamertag }));
      setRememberMe(true);
    }
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  // تسجيل الدخول اليدوي
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.gamertag || !formData.password) {
      setError('❌ يرجى إدخال المعرف وكلمة السر');
      setLoading(false);
      return;
    }

    try {
      // البحث عن المستخدم باستخدام المعرف من Supabase للحصول على البريد الفعلي
      const userData = await getUserByGamertag(formData.gamertag.toLowerCase());

      if (!userData || !userData.email) {
        setError('❌ لم يتم العثور على حساب بهذا المعرف');
        setLoading(false);
        return;
      }

      const email = userData.email;
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        formData.password,
      );

      if (rememberMe) {
        localStorage.setItem('rememberedGamertag', formData.gamertag);
      } else {
        localStorage.removeItem('rememberedGamertag');
      }

      sessionStorage.setItem('userGamertag', formData.gamertag);
      sessionStorage.setItem('userId', userCredential.user.uid);

      const role = userData.role || 'user';
      applyUserSession(role, userData);

      navigate(getRedirectPath(role));
    } catch (err) {
      console.error('Login error:', err);
      switch (err.code) {
        case 'auth/user-not-found':
          setError('❌ لم يتم العثور على حساب بهذا المعرف');
          break;
        case 'auth/wrong-password':
          setError('❌ كلمة السر غير صحيحة');
          break;
        case 'auth/invalid-email':
          setError('❌ صيغة المعرف غير صالحة');
          break;
        case 'auth/invalid-credential':
          setError('❌ بيانات المعرف أو كلمة السر غير صحيحة');
          break;
        case 'auth/too-many-requests':
          setError(
            '❌ تم تعطيل الحساب مؤقتاً بسبب كثرة المحاولات، حاول لاحقاً',
          );
          break;
        default:
          setError('❌ خطأ في المعرف أو كلمة السر، تأكد من بياناتك');
      }
    } finally {
      setLoading(false);
    }
  };

  // تسجيل الدخول بجوجل
  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;
      const gamertag = email ? email.split('@')[0] : 'google_user';

      sessionStorage.setItem('userGamertag', gamertag);
      sessionStorage.setItem('userId', result.user.uid);

      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('uid', result.user.uid)
        .single();

      const role = userData?.role || 'user';
      applyUserSession(role, {
        ...userData,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      });
      navigate(getRedirectPath(role));
    } catch (err) {
      console.error('Google login error:', err);
      // تجاهل خطأ popup-closed-by-user لأنه يحدث بسبب COOP polling فقط
      if (err.code === 'auth/popup-closed-by-user') {
        // لا شيء - المستخدم ألغى العملية
      } else if (err.code === 'auth/popup-blocked') {
        setError(
          '❌ تم حظر النافذة المنبثقة، اسمح للنوافذ المنبثقة وحاول مرة أخرى',
        );
      } else if (err.code === 'auth/unauthorized-domain') {
        setError(
          '❌ هذا النطاق غير مصرح به في Firebase. أضف النطاق إلى Firebase Console.',
        );
      } else {
        setError('❌ فشل تسجيل الدخول بواسطة جوجل، حاول مرة أخرى');
      }
      setLoading(false);
    }
  };

  // ========== دالة نسيت كلمة السر باستخدام Firebase Auth + EmailJS ==========
  const handleForgotPassword = useCallback(() => {
    setShowResetDialog(true);
    setResetEmail('');
    setResetSuccess(false);
    setResetError('');
  }, []);

  // إرسال طلب إعادة التعيين عبر Firebase لتوليد الرابط و EmailJS لإرسال البريد
  const handleSendResetWithEmailJS = useCallback(async () => {
    if (!resetEmail.trim()) {
      setResetError('يرجى إدخال بريدك الإلكتروني');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(resetEmail)) {
      setResetError('يرجى إدخال بريد إلكتروني صحيح');
      return;
    }

    setResetLoading(true);
    setResetError('');

    try {
      // استخدام Firebase لتوليد الرابط + EmailJS لإرسال البريد بالقالب المخصص
      const result = await sendResetEmailViaEmailJS(
        resetEmail,
        `${window.location.origin}/reset-password`,
      );

      if (result.success) {
        console.log(`✅ Email sent to: ${resetEmail}`);
        setResetSuccess(true);
        setTimeout(() => {
          setShowResetDialog(false);
          setResetSuccess(false);
          setResetEmail('');
        }, 2500);
      } else {
        setResetError(result.error || 'فشل إرسال البريد');
      }
    } catch (err) {
      console.error('Reset email error:', err);
      setResetError(
        err.message || 'حدث خطأ في إرسال البريد. يرجى المحاولة لاحقاً',
      );
    } finally {
      setResetLoading(false);
    }
  }, [resetEmail]);

  // إغلاق نافذة الاستعادة
  const handleCloseResetDialog = useCallback(() => {
    setShowResetDialog(false);
    setResetEmail('');
    setResetError('');
    setResetSuccess(false);
  }, []);

  return (
    <div
      className="login-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <ResetPasswordDialog
        show={showResetDialog}
        onClose={handleCloseResetDialog}
        resetEmail={resetEmail}
        setResetEmail={setResetEmail}
        resetError={resetError}
        setResetError={setResetError}
        resetLoading={resetLoading}
        resetSuccess={resetSuccess}
        onSendReset={handleSendResetWithEmailJS}
      />

      <div className="login-overlay">
        <div className="login-container">
          <div className="login-card">
            <div className="login-header">
              <div className="logo-icon">🎱</div>
              <h1>مرحباً بعودتك</h1>
              <p>سجل دخولك لمتابعة ترتيبك في بطولة Kimouarena</p>
            </div>

            {error && !showResetDialog && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="login-form">
              <div className="input-group">
                <label>معرف التوب التوب</label>
                <div className="input-icon">
                  <span className="icon">🎯</span>
                  <input
                    type="text"
                    name="gamertag"
                    placeholder="أدخل معرفك هنا"
                    value={formData.gamertag}
                    onChange={handleChange}
                    disabled={loading}
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="input-group">
                <label>كلمة السر</label>
                <div className="input-icon">
                  <span className="icon">🔒</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="********"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <div className="options-row">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                  />
                  <span>تذكرني</span>
                </label>
                <button
                  type="button"
                  className="forgot-link"
                  onClick={handleForgotPassword}
                >
                  نسيت كلمة السر؟
                </button>
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? (
                  <span className="loading-spinner">⏳</span>
                ) : (
                  'تسجيل الدخول'
                )}
              </button>
            </form>

            <div className="divider">
              <span>أو</span>
            </div>

            <button
              type="button"
              className="google-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
              />
              الدخول بواسطة جوجل
            </button>

            <div className="register-link">
              ليس لديك حساب؟ <Link to="/register">سجل الآن</Link>
            </div>

            <div className="login-footer">
              <p>© 2026 Kimouarena - منصة البلياردو العربية</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
