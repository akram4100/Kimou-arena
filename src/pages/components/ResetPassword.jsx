// src/pages/ResetPassword.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import backgroundImage from '../../assets/kimouarena-bg.png';
import '../../styles/ResetPassword.css';

const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [oobCode, setOobCode] = useState('');

  // التحقق من وجود oobCode في الرابط
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const code = urlParams.get('oobCode');

    if (code) {
      setOobCode(code);
      // التحقق من صحة الرمز
      verifyPasswordResetCode(auth, code).catch((err) => {
        console.error('Invalid reset code:', err);
        setError('⚠️ رابط إعادة التعيين غير صالح أو منتهي الصلاحية');
      });
    } else {
      setError('⚠️ رابط إعادة التعيين غير صالح أو منتهي الصلاحية');
    }
  }, [location]);

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!oobCode) {
      setError('❌ رابط إعادة التعيين غير صالح');
      return;
    }

    if (password.length < 6) {
      setError('❌ كلمة السر يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    if (password !== confirmPassword) {
      setError('❌ كلمة السر غير متطابقة');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await confirmPasswordReset(auth, oobCode, password);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      console.error('Reset password error:', err);
      switch (err.code) {
        case 'auth/expired-action-code':
          setError('❌ انتهت صلاحية رابط إعادة التعيين');
          break;
        case 'auth/invalid-action-code':
          setError('❌ رابط إعادة التعيين غير صالح');
          break;
        case 'auth/user-disabled':
          setError('❌ الحساب معطل');
          break;
        case 'auth/user-not-found':
          setError('❌ لم يتم العثور على المستخدم');
          break;
        case 'auth/weak-password':
          setError('❌ كلمة السر ضعيفة جداً');
          break;
        default:
          setError('❌ حدث خطأ أثناء إعادة تعيين كلمة السر');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="reset-root"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="reset-overlay">
        <div className="reset-container">
          <div className="reset-card">
            <div className="reset-header">
              <div className="logo-icon">🎱</div>
              <h1>كيموارينا</h1>
              <p>تعيين كلمة سر جديدة</p>
            </div>

            <div className="lock-icon">
              <div className="lock-circle">
                <span>🔐</span>
              </div>
            </div>

            {error && (
              <div className="error-message">
                <span>⚠️</span> {error}
              </div>
            )}

            {success ? (
              <div className="success-message">
                <div className="success-icon">✅</div>
                <h2>تم تغيير كلمة السر بنجاح!</h2>
                <p>جاري تحويلك إلى صفحة تسجيل الدخول...</p>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="reset-form">
                <div className="input-group">
                  <label>كلمة السر الجديدة</label>
                  <input
                    type="password"
                    placeholder="********"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <small>6 أحرف على الأقل</small>
                </div>

                <div className="input-group">
                  <label>تأكيد كلمة السر</label>
                  <input
                    type="password"
                    placeholder="********"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="reset-btn" disabled={loading}>
                  {loading ? 'جاري التغيير...' : 'تغيير كلمة السر'}
                </button>
              </form>
            )}

            <div className="footer">
              <p>© 2026 كيموارينا - جميع الحقوق محفوظة</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
