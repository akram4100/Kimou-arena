// src/pages/Register.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, googleProvider } from '../lib/firebase';
import { GoogleAuthProvider } from 'firebase/auth';
import { supabase, createUser, checkGamertagExists, checkEmailExists, uploadAvatar, uploadCover } from '../lib/supabase';
import { createUserWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import backgroundImage from '../assets/kimouarena-bg.png';
import '../styles/Register.css';

const Register = () => {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [tempUser, setTempUser] = useState(null);
  const [authMethod, setAuthMethod] = useState(null);
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState(null);
  
  const [manualData, setManualData] = useState({
    gamertag: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [profileData, setProfileData] = useState({
    gamertag: '',
    age: '',
    country: '🇩🇿 الجزائر',
    bio: '',
    level: 'Beginner'
  });
  
  const [avatar, setAvatar] = useState({
    file: null,
    preview: null,
    url: null,
    status: 'idle',
    progress: 0
  });
  
  const [cover, setCover] = useState({
    file: null,
    preview: null,
    url: null,
    status: 'idle'
  });
  
  const countries = [
    '🇩🇿 الجزائر', '🇲🇦 المغرب', '🇹🇳 تونس', '🇱🇾 ليبيا', '🇲🇷 موريتانيا',
    '🇪🇬 مصر', '🇸🇩 السودان', '🇸🇴 الصومال', '🇩🇯 جيبوتي', '🇰🇲 جزر القمر',
    '🇸🇦 السعودية', '🇦🇪 الإمارات', '🇰🇼 الكويت', '🇶🇦 قطر', '🇧🇭 البحرين',
    '🇴🇲 عمان', '🇾🇪 اليمن', '🇮🇶 العراق', '🇸🇾 سوريا', '🇯🇴 الأردن', '🇱🇧 لبنان', '🇵🇸 فلسطين'
  ];
  
  const levels = [
    { value: 'Beginner', label: '🌱 مبتدئ' },
    { value: 'Intermediate', label: '📈 متوسط' },
    { value: 'Advanced', label: '🎯 متقدم' },
    { value: 'Pro', label: '🏆 محترف' }
  ];
  
  const bioSuggestions = [
    '🏆 لاعب بلياردو محترف، أبحث عن التحدي',
    '🎱 عاشق البلياردو منذ الصغر',
    '⭐ بطل سابق في بطولات المنطقة',
    '🔥 ألعب بشغف، أدمنت الفوز',
    '🎯 هدفي أن أصبح رقم 1'
  ];
  
  // التحقق من المستخدم المسجل
  useEffect(() => {
    const checkLoggedInUser = async () => {
      const user = auth.currentUser;
      if (user) {
        const { data: existingUser } = await supabase
          .from('users')
          .select('uid')
          .eq('uid', user.uid)
          .maybeSingle();
        
        if (existingUser) {
          navigate('/dashboard');
        }
      }
    };
    checkLoggedInUser();
  }, [navigate]);
  
  // ==================== دوال التحقق ====================
  const validateGamertag = (gamertag) => {
    if (!gamertag) return 'معرف التوب توب مطلوب';
    if (!/^\d+$/.test(gamertag)) return 'أرقام فقط';
    if (gamertag.length < 7) return `ناقص ${7 - gamertag.length} أرقام`;
    if (gamertag.length > 10) return `زيادة ${gamertag.length - 10} أرقام`;
    return null;
  };
  
  const validateEmail = (email) => {
    if (!email) return 'البريد الإلكتروني مطلوب';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'بريد إلكتروني غير صالح';
    return null;
  };
  
  const validatePassword = (password) => {
    if (!password) return 'كلمة السر مطلوبة';
    if (password.length < 6) return '6 أحرف على الأقل';
    return null;
  };
  
  // ==================== دوال الصور ====================
  const handleAvatarSelect = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatar(prev => ({ ...prev, preview: reader.result, status: 'uploading' }));
    };
    reader.readAsDataURL(file);
    
    try {
      if (tempUser?.uid) {
        const url = await uploadAvatar(tempUser.uid, file, (progress) => {
          setAvatar(prev => ({ ...prev, progress }));
        });
        setAvatar({ file, preview: url, url, status: 'done', progress: 100 });
      } else {
        setAvatar({ file, preview: reader.result, url: null, status: 'pending', progress: 100 });
      }
    } catch (err) {
      setAvatar(prev => ({ ...prev, status: 'error' }));
      setError('فشل رفع الصورة');
    }
  };
  
  const handleCoverSelect = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setCover(prev => ({ ...prev, preview: reader.result }));
    reader.readAsDataURL(file);
    
    try {
      if (tempUser?.uid) {
        const url = await uploadCover(tempUser.uid, file);
        setCover({ file, preview: url, url, status: 'done' });
      } else {
        setCover({ file, preview: reader.result, url: null, status: 'pending' });
      }
    } catch (err) {
      setCover(prev => ({ ...prev, status: 'error' }));
    }
  };
  
  const removeAvatar = () => setAvatar({ file: null, preview: null, url: null, status: 'idle', progress: 0 });
  const removeCover = () => setCover({ file: null, preview: null, url: null, status: 'idle' });
  
  const handleManualChange = (e) => {
    const { name, value } = e.target;
    if (name === 'gamertag') {
      const numbersOnly = value.replace(/[^\d]/g, '').slice(0, 10);
      setManualData(prev => ({ ...prev, [name]: numbersOnly }));
    } else {
      setManualData(prev => ({ ...prev, [name]: value }));
    }
    setError('');
  };
  
  const randomBio = () => {
    setProfileData(prev => ({ ...prev, bio: bioSuggestions[Math.floor(Math.random() * bioSuggestions.length)] }));
  };
  
  // التحقق من البريد المكرر
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (manualData.email && validateEmail(manualData.email) === null) {
        setEmailChecking(true);
        const exists = await checkEmailExists(manualData.email);
        setEmailAvailable(!exists);
        setEmailChecking(false);
      } else {
        setEmailAvailable(null);
      }
    }, 800);
    
    return () => clearTimeout(timer);
  }, [manualData.email]);
  
  // ==================== التسجيل اليدوي ====================
  const handleManualSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const gamertagError = validateGamertag(manualData.gamertag);
    if (gamertagError) {
      setError(gamertagError);
      setLoading(false);
      return;
    }
    
    if (!manualData.username.trim()) {
      setError('اسم المستخدم مطلوب');
      setLoading(false);
      return;
    }
    
    const emailError = validateEmail(manualData.email);
    if (emailError) {
      setError(emailError);
      setLoading(false);
      return;
    }
    
    const passwordError = validatePassword(manualData.password);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }
    
    if (manualData.password !== manualData.confirmPassword) {
      setError('كلمة السر غير متطابقة');
      setLoading(false);
      return;
    }
    
    if (emailAvailable === false) {
      setError('❌ هذا البريد مسجل بالفعل');
      setLoading(false);
      return;
    }
    
    const gamertagExists = await checkGamertagExists(manualData.gamertag);
    if (gamertagExists) {
      setError(`❌ المعرف ${manualData.gamertag} مستخدم بالفعل`);
      setLoading(false);
      return;
    }
    
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        manualData.email, 
        manualData.password
      );
      
      await updateProfile(userCredential.user, {
        displayName: manualData.username
      });
      
      const temp = {
        uid: userCredential.user.uid,
        email: manualData.email,
        name: manualData.username,
        gamertag: manualData.gamertag
      };
      
      setAuthMethod('manual');
      setTempUser(temp);
      
      if (avatar.file && avatar.status === 'pending') {
        setAvatar(prev => ({ ...prev, status: 'uploading', progress: 0 }));
        const url = await uploadAvatar(temp.uid, avatar.file, (progress) => {
          setAvatar(prev => ({ ...prev, progress }));
        });
        setAvatar(prev => ({ ...prev, url, status: 'done', progress: 100 }));
      }
      
      if (cover.file && cover.status === 'pending') {
        const url = await uploadCover(temp.uid, cover.file);
        setCover(prev => ({ ...prev, url, status: 'done' }));
      }
      
      setStep(2);
      
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('❌ هذا البريد مسجل بالفعل');
      } else if (err.code === 'auth/weak-password') {
        setError('❌ كلمة السر ضعيفة');
      } else {
        setError('❌ حدث خطأ في التسجيل');
      }
    } finally {
      setLoading(false);
    }
  };
  
  // ==================== التسجيل بـ Google ====================
// src/pages/Register.jsx

const handleGoogleSignUp = async () => {
  // منع النقر المتكرر أثناء العملية
  if (loading) return;
  
  setLoading(true);
  setError('');
  
  try {
    // إنشاء provider جديد مع النطاقات المطلوبة
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({
      prompt: 'select_account',
    });
    
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    // التحقق من وجود البريد الإلكتروني
    if (!user.email) {
      throw new Error('لم نتمكن من الحصول على بريدك الإلكتروني. الرجاء تحديث الصفحة والمحاولة مرة أخرى.');
    }
    
    // التحقق من وجود المستخدم في Supabase
    const { data: existingUser } = await supabase
      .from('users')
      .select('uid')
      .eq('uid', user.uid)
      .maybeSingle();
    
    // إذا كان المستخدم موجوداً بالفعل، انتقل إلى لوحة التحكم مباشرة
    if (existingUser) {
      sessionStorage.setItem('userId', existingUser.uid);
      sessionStorage.setItem('userEmail', user.email);
      sessionStorage.setItem('userName', user.displayName || '');
      navigate('/dashboard');
      return;
    }
    
    // تخزين بيانات المستخدم الجديد مؤقتاً
    const temp = {
      uid: user.uid,
      email: user.email,
      name: user.displayName || '',
      avatar: null
    };
    
    setAuthMethod('google');
    setTempUser(temp);

    // الانتقال إلى الخطوة الثانية لإكمال الملف الشخصي
    setStep(2);
    
  } catch (err) {
    console.error('Google sign up error:', err);
    
    // معالجة الأخطاء المختلفة
    if (err.code === 'auth/popup-closed-by-user') {
      setError('❌ تم إغلاق النافذة قبل إكمال التسجيل');
    } else if (err.code === 'auth/account-exists-with-different-credential') {
      setError('❌ يوجد حساب مرتبط بهذا البريد باستخدام طريقة أخرى. يرجى تسجيل الدخول باستخدام الطريقة الأصلية');
    } else if (err.message && err.message.includes('البريد الإلكتروني')) {
      setError(err.message);
    } else {
      setError('❌ فشل التسجيل بواسطة جوجل: ' + (err.message || 'يرجى المحاولة مرة أخرى'));
    }
  } finally {
    setLoading(false);
  }
};
  
  // ==================== إكمال التسجيل ====================
  const handleComplete = async () => {
    let finalGamertag;
    
    if (authMethod === 'manual') {
      finalGamertag = tempUser.gamertag;
    } else {
      finalGamertag = profileData.gamertag;
      const gamertagError = validateGamertag(finalGamertag);
      if (gamertagError) {
        setError(gamertagError);
        return;
      }
      const exists = await checkGamertagExists(finalGamertag);
      if (exists) {
        setError(`❌ المعرف ${finalGamertag} مستخدم بالفعل`);
        return;
      }
    }
    
    if (!avatar.url) {
      setError('❌ صورة الأفتار مطلوبة');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const userData = {
        uid: tempUser.uid,
        name: tempUser.name,
        email: tempUser.email,
        gamertag: finalGamertag,
        age: profileData.age ? parseInt(profileData.age) : null,
        country: profileData.country,
        level: profileData.level,
        bio: profileData.bio || '',
        avatar: avatar.url,
        cover: cover.url || null,
        total_points: 0,
        tournaments: [],
        achievements: [],
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      await createUser(userData);
      
      sessionStorage.setItem('userId', tempUser.uid);
      sessionStorage.setItem('userGamertag', finalGamertag);
      sessionStorage.setItem('userAvatar', avatar.url);
      sessionStorage.setItem('userName', tempUser.name);
      sessionStorage.setItem('userEmail', tempUser.email);
      sessionStorage.setItem('userLevel', profileData.level);
      
      navigate('/dashboard');
      
    } catch (err) {
      console.error(err);
      setError('❌ حدث خطأ في حفظ البيانات: ' + err.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="register-root" style={{ backgroundImage: `url(${backgroundImage})` }}>
      <div className="register-overlay">
        <div className="register-container">
          <div className="register-card">
            
            {/* ==================== الخطوة الأولى ==================== */}
            {step === 1 && (
              <>
                <div className="register-header">
                  <div className="logo-icon">🎱</div>
                  <h1>انضم إلى كيموارينا</h1>
                  <p>سجل حسابك وابدأ رحلتك في عالم البلياردو</p>
                </div>
                
                {error && (
                  <div className="error-message">
                    <span>⚠️</span> {error}
                    <button onClick={() => setError('')}>✕</button>
                  </div>
                )}
                
                <button className="google-btn" onClick={handleGoogleSignUp} disabled={loading}>
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" />
                  {loading ? 'جاري الاتصال...' : 'التسجيل بواسطة جوجل'}
                </button>
                
                <div className="divider"><span>أو</span></div>
                
                <form onSubmit={handleManualSignUp} className="register-form">
                  <div className="input-group">
                    <label>معرف التوب توب <span>*</span></label>
                    <input
                      type="text"
                      name="gamertag"
                      placeholder="7-10 أرقام فقط"
                      value={manualData.gamertag}
                      onChange={handleManualChange}
                      disabled={loading}
                    />
                    <div className="input-hint">
                      {manualData.gamertag.length}/10 أرقام
                      {manualData.gamertag.length > 0 && manualData.gamertag.length < 7 && (
                        <span className="warning">⚠️ ناقص {7 - manualData.gamertag.length}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="input-group">
                    <label>اسم المستخدم <span>*</span></label>
                    <input
                      type="text"
                      name="username"
                      placeholder="كيف يناديك الآخرون؟"
                      value={manualData.username}
                      onChange={handleManualChange}
                      disabled={loading}
                    />
                  </div>
                  
                  <div className="input-group">
                    <label>البريد الإلكتروني <span>*</span></label>
                    <input
                      type="email"
                      name="email"
                      placeholder="example@email.com"
                      value={manualData.email}
                      onChange={handleManualChange}
                      disabled={loading}
                      className={emailAvailable === false ? 'invalid' : emailAvailable === true ? 'valid' : ''}
                    />
                    {emailChecking && <div className="input-hint checking">جاري التحقق...</div>}
                    {emailAvailable === false && !emailChecking && manualData.email && (
                      <div className="input-hint error">⚠️ هذا البريد مسجل بالفعل. <Link to="/login">تسجيل الدخول</Link></div>
                    )}
                    {emailAvailable === true && !emailChecking && manualData.email && (
                      <div className="input-hint success">✓ البريد متاح</div>
                    )}
                  </div>
                  
                  <div className="input-group">
                    <label>كلمة السر <span>*</span></label>
                    <input
                      type="password"
                      name="password"
                      placeholder="********"
                      value={manualData.password}
                      onChange={handleManualChange}
                      disabled={loading}
                    />
                    <div className="input-hint">6 أحرف على الأقل</div>
                  </div>
                  
                  <div className="input-group">
                    <label>تأكيد كلمة السر <span>*</span></label>
                    <input
                      type="password"
                      name="confirmPassword"
                      placeholder="********"
                      value={manualData.confirmPassword}
                      onChange={handleManualChange}
                      disabled={loading}
                    />
                    {manualData.confirmPassword && manualData.password !== manualData.confirmPassword && (
                      <div className="input-hint error">⚠️ كلمة السر غير متطابقة</div>
                    )}
                  </div>
                  
                  <button type="submit" className="register-btn" disabled={loading || emailAvailable === false}>
                    {loading ? 'جاري التسجيل...' : 'إنشاء حساب'}
                  </button>
                </form>
                
                <div className="login-link">
                  لديك حساب بالفعل؟ <Link to="/login">تسجيل دخول</Link>
                </div>
              </>
            )}
            
            {/* ==================== الخطوة الثانية ==================== */}
            {step === 2 && (
              <>
                <div className="register-header">
                  <div className="logo-icon">✨</div>
                  <h1>أكمل ملفك الشخصي</h1>
                  <p>أضف صورتك ومعلوماتك</p>
                </div>
                
                {error && (
                  <div className="error-message">
                    <span>⚠️</span> {error}
                    <button onClick={() => setError('')}>✕</button>
                  </div>
                )}
                
                {authMethod === 'google' && (
                  <div className="field">
                    <label>🔢 معرف التوب توب <span>*</span></label>
                    <input
                      type="text"
                      placeholder="7-10 أرقام فقط"
                      value={profileData.gamertag}
                      onChange={(e) => {
                        const numbersOnly = e.target.value.replace(/[^\d]/g, '').slice(0, 10);
                        setProfileData(prev => ({ ...prev, gamertag: numbersOnly }));
                      }}
                    />
                    <div className="input-hint">
                      {profileData.gamertag.length}/10 أرقام
                      {profileData.gamertag.length > 0 && profileData.gamertag.length < 7 && (
                        <span className="warning">⚠️ ناقص {7 - profileData.gamertag.length}</span>
                      )}
                    </div>
                  </div>
                )}
                
                {authMethod === 'manual' && (
                  <div className="field readonly-field">
                    <label>🔢 معرف التوب توب</label>
                    <div className="readonly-value">
                      <span className="gamertag-display">@{tempUser?.gamertag}</span>
                      <small className="hint-text">(تم اختياره مسبقاً)</small>
                    </div>
                  </div>
                )}
                
                <div className="images-row">
                  <div className="image-field">
                    <label>صورة الأفتار <span>*</span></label>
                    {avatar.preview ? (
                      <div className="avatar-box">
                        <img src={avatar.preview} alt="avatar" />
                        {avatar.status === 'uploading' && (
                          <div className="overlay">
                            <div className="spin"></div>
                            <span>{Math.round(avatar.progress)}%</span>
                          </div>
                        )}
                        <button className="remove" onClick={removeAvatar}>✕</button>
                      </div>
                    ) : (
                      <label className="upload-btn">
                        <input type="file" accept="image/*" onChange={e => handleAvatarSelect(e.target.files[0])} hidden />
                        <span>📸</span>
                        <span>اختر</span>
                      </label>
                    )}
                  </div>
                  
                  <div className="image-field">
                    <label>صورة الخلفية</label>
                    {cover.preview ? (
                      <div className="cover-box">
                        <img src={cover.preview} alt="cover" />
                        <button className="remove-cover" onClick={removeCover}>✕</button>
                      </div>
                    ) : (
                      <label className="upload-cover-btn">
                        <input type="file" accept="image/*" onChange={e => handleCoverSelect(e.target.files[0])} hidden />
                        <span>🖼️</span>
                        <span>اختر</span>
                      </label>
                    )}
                  </div>
                </div>
                
                <div className="row">
                  <div className="field half">
                    <label>🎂 العمر</label>
                    <input type="number" placeholder="اختياري" value={profileData.age} onChange={e => setProfileData(prev => ({ ...prev, age: e.target.value }))} />
                  </div>
                  <div className="field half">
                    <label>🌍 الدولة</label>
                    <select value={profileData.country} onChange={e => setProfileData(prev => ({ ...prev, country: e.target.value }))}>
                      {countries.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                
                <div className="field">
                  <label>🏆 المستوى</label>
                  <div className="level-buttons">
                    {levels.map(l => (
                      <button key={l.value} className={`level-btn ${profileData.level === l.value ? 'active' : ''}`} onClick={() => setProfileData(prev => ({ ...prev, level: l.value }))}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="field">
                  <label>📝 نبذة عني</label>
                  <textarea rows="3" placeholder="اكتب نبذة عن نفسك..." value={profileData.bio} onChange={e => setProfileData(prev => ({ ...prev, bio: e.target.value }))} />
                  <button className="random-bio" onClick={randomBio}>🎲 اقتراح عشوائي</button>
                </div>
                
                <div className="action-buttons">
                  <button className="back-btn" onClick={() => setStep(1)} disabled={loading}>← رجوع</button>
                  <button className="complete-btn" onClick={handleComplete} disabled={loading || (authMethod === 'google' && !profileData.gamertag) || avatar.status === 'uploading'}>
                    {loading ? 'جاري الحفظ...' : '✅ إكمال التسجيل'}
                  </button>
                </div>
              </>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;