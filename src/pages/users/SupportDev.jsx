import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { initializePaddle } from '@paddle/paddle-js'; // استيراد المكتبة الرسمية الحديثة
import '../../styles/app.css';

const SupportDev = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('support');
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [amount, setAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const [cryptoCurrency, setCryptoCurrency] = useState('USDT');
  const [paddle, setPaddle] = useState(null); // تخزين نسخة بادل المفعّلة
  const [toast, setToast] = useState(null); // حالة الإشعارات

  const userId = sessionStorage.getItem('userId');
  const userRole = sessionStorage.getItem('userRole');
  const userData = JSON.parse(sessionStorage.getItem('userData') || '{}');

  const MERCHANT_ID = '189a04d4-b4fd-4931-8e7b-25746618274f';

  // 1️⃣ تهيئة مكتبة Paddle Billing الحديثة عند تحميل الصفحة (بيئة الاختبار Sandbox)
  useEffect(() => {
    initializePaddle({ 
      environment: 'production', // تحول إلى production عند الإطلاق الحي
      token: 'live_b908379cb0e256d351e9cce361a' // ⚠️ ضع هنا الـ Client Token الخاص بك من Sandbox
    }).then((paddleInstance) => {
      if (paddleInstance) {
        setPaddle(paddleInstance);
      }
    }).catch((err) => console.error("Paddle init error:", err));
  }, []);

  // التحقق من العودة من بوابات الدفع عبر URL parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentSuccess = params.get('success');
    const paymentClosed = params.get('closed');
    
    if (paymentSuccess === 'true') {
      setToast({ type: 'success', message: '✅ تم الدفع بنجاح! شكراً لدعمك 💝' });
      // تسجيل الدفع في Supabase
      const savePayment = async () => {
        try {
          const { supabase } = await import('../../lib/supabase');
          await supabase.from('payments').insert([{
            user_id: userId,
            amount: parseFloat(amount) || 0,
            currency: 'USD',
            status: 'completed',
            created_at: new Date().toISOString()
          }]);
        } catch (e) {
          console.error('Failed to save payment:', e);
        }
      };
      savePayment();
      // تنظيف الـ URL
      window.history.replaceState({}, '', '/support');
    } else if (paymentClosed === 'true') {
      setToast({ type: 'info', message: 'ℹ️ تم إلغاء عملية الدفع.' });
      window.history.replaceState({}, '', '/support');
    }
  }, []);

  // إخفاء التوست تلقائياً
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const menuItems = [
    { id: 'dashboard', name: 'الرئيسية', icon: '🏠', path: '/dashboard' },
    { id: 'tournaments', name: 'البطولات', icon: '🏆', path: '/tournaments' },
    { id: 'statistics', name: 'الإحصائيات', icon: '📊', path: '/statistics' },
    { id: 'leaderboard', name: 'المتصدرين', icon: '🥇', path: '/leaderboard' },
    { id: 'profile', name: 'الملف الشخصي', icon: '👤', path: '/profile' },
    { id: 'settings', name: 'الإعدادات', icon: '⚙️', path: '/settings' },
    { id: 'support', name: 'دعم المطورين', icon: '💝', path: '/support' },
  ];

  const handleMenuClick = (item) => {
    setActiveMenu(item.id);
    navigate(item.path);
  };

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/login');
  };

  const donationAmounts = [5, 10, 20, 50, 100];

  const handleAmountSelect = (val) => {
    setAmount(val.toString());
  };

  // 2️⃣ دالة الدفع الحديثة عبر نافذة الـ Overlay المدمجة
  const handlePaddleCheckout = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    
    if (!paddle) {
      alert('⏳ جاري تحميل بوابة الدفع، يرجى المحاولة مرة أخرى خلال ثوانٍ.');
      return;
    }

    setSelectedMethod('visa');
    setProcessing(true);

    // خريطة لربط كل مبلغ مالي بالـ Price ID الخاص به في لوحة تحكم Paddle Sandbox
    // ⚠️ قم باستبدال الرموز أدناه بمعرفات الأسعار الحقيقية التي أنشأتها للمنتج
    const priceMap = {
      '5': 'pri_01kswzeqr156m9gwbz284bz1fr', // معرف سعر 5 دولار
      '10': 'pri_01kszceq5vd5n02adys5bqw47p', // معرف سعر 10 دولار
      '20': 'pri_01kszchd1tj4e9r98tvrn3dytb', // معرف سعر 20 دولار
      '50': 'pri_01kszcjmz8hrxfpanphnv2ptgr', // معرف سعر 50 دولار
      '100': 'pri_01kszcrgxxp54snvw3d2wjaq7k', // معرف سعر 100 دولار
    };

    const selectedPriceId = priceMap[amount];
    console.log("المبلغ المختار:", amount, "ومعرف السعر المرسل لبادل:", selectedPriceId);
    // تنبيه أمني وتوجيهي بخصوص المبالغ المخصصة في النظام الجديد
    if (!selectedPriceId) {
      alert('⚠️ نظام Paddle Billing الحديث يتطلب توليد المعاملات المخصصة من الـ Backend أولاً لحمايتها. لتجربة الدفع حالياً، يرجى اختيار أحد المبالغ الجاهزة ($5, $10, $20, $50, $100).');
      setProcessing(false);
      return;
    }

    try {
      // فتح نافذة الدفع الاحترافية فوق الموقع مباشرة
      paddle.Checkout.open({
        items: [{ priceId: selectedPriceId, quantity: 1 }],
        settings: {
          displayMode: 'overlay',
          theme: 'light',
          locale: 'en',
          successUrl: window.location.origin + '/support?success=true'
        }
      });
    } catch (err) {
      console.error('Paddle open checkout error:', err);
      alert('❌ حدث خطأ أثناء فتح نافذة الدفع.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCryptoSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setSelectedMethod('crypto');
    setProcessing(true);
    try {
      const res = await fetch('/.netlify/functions/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          userId,
          merchantId: MERCHANT_ID,
          success_url: window.location.origin + '/support?success=true',
          cancel_url: window.location.origin + '/support?closed=true',
        }),
      });
      const data = await res.json();
      if (data.success) {
        window.location.href = data.url;
      } else {
        alert('❌ حدث خطأ: ' + (data.error || 'Unknown error'));
        setProcessing(false);
      }
    } catch (err) {
      alert('❌ خطأ في الاتصال: ' + err.message);
      setProcessing(false);
    }
  };

  const handleCryptoCopy = (address) => {
    navigator.clipboard.writeText(address);
    alert('✅ تم نسخ العنوان!');
  };

  const cryptoAddresses = {
    USDT: '0x1a2B3c4D5e6F7g8H9i0J1k2L3m4N5o6P7q8R9s0T',
    BTC: 'bc1qar0srrr7xw0gxq9l53xf4ln0l7x9y5z0v3n2m1',
    ETH: '0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18',
    BNB: 'bnb1ar0srrr7xw0gxq9l53xf4ln0l7x9y5z0v3n2m1',
  };

  const isValidAmount = amount && parseFloat(amount) > 0;

  return (
    <div className="support-page" dir="rtl">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userData={userData}
        userRole={userRole}
        activeMenu={activeMenu}
        onMenuClick={handleMenuClick}
        onLogout={handleLogout}
        menuItems={menuItems}
      />

      <header className="app-header">
        <div className="header-left">
          <button className="menu-toggle-btn" onClick={() => setSidebarOpen(true)} aria-label="فتح القائمة">
            ☰
          </button>
          <h1 className="page-title">💝 دعم المطورين</h1>
        </div>
      </header>

      <div className="support-content">
        <div className="support-container">
          <div className="support-hero">
            <div className="support-hero-icon">💝</div>
            <h2 className="support-hero-title">ادعم تطوير كيموارينا</h2>
            <p className="support-hero-text">
              ساعدنا في تحسين المنصة وتطوير ميزات جديدة. دعمك يساهم في استمرارية
              التطوير وتقديم أفضل تجربة لعشاق البلياردو في العالم العربي.
            </p>
          </div>

          <div className="support-section">
            <h3 className="support-section-title">اختر المبلغ</h3>
            <div className="support-amounts">
              {donationAmounts.map((val) => (
                <button
                  key={val}
                  className={`support-amount-btn ${amount === val.toString() ? 'active' : ''}`}
                  onClick={() => handleAmountSelect(val)}
                >
                  <span className="support-amount-value">${val}</span>
                  <span className="support-amount-currency">دولار</span>
                </button>
              ))}
            </div>
            <div className="support-custom-amount">
              <label>مبلغ مخصص</label>
              <div className="support-input-group">
                <span className="support-input-currency">$</span>
                <input
                  type="number"
                  placeholder="أدخل المبلغ..."
                  value={amount}
                  readOnly={true}
                  onChange={(e) => setAmount(e.target.value)}
                  className="support-input"
                  min="1"
                />
              </div>
            </div>
          </div>

          {isValidAmount && (
            <div className="support-section">
              <h3 className="support-section-title">طريقة الدفع</h3>

              {/* 1. Visa / Mastercard (Primary) */}
              <button
                className="support-pay-btn support-pay-btn--primary"
                onClick={handlePaddleCheckout}
                disabled={processing}
              >
                <div className="support-pay-btn-content">
                  <div className="support-pay-btn-left">
                    <span className="support-pay-btn-icon">💳</span>
                    <div className="support-pay-btn-info">
                      <span className="support-pay-btn-label">Pay with Visa / Mastercard</span>
                      <span className="support-pay-btn-desc">Secure payment via Paddle</span>
                    </div>
                  </div>
                  <span className="support-pay-btn-arrow">→</span>
                </div>
              </button>

              {/* 2. Crypto (Secondary) */}
              <button
                className="support-pay-btn support-pay-btn--secondary"
                onClick={handleCryptoSubmit}
                disabled={processing}
                style={{ marginTop: 10 }}
              >
                <div className="support-pay-btn-content">
                  <div className="support-pay-btn-left">
                    <span className="support-pay-btn-icon">🪙</span>
                    <div className="support-pay-btn-info">
                      <span className="support-pay-btn-label">Pay with Crypto</span>
                      <span className="support-pay-btn-desc">USDT, BTC, ETH, BNB via Cryptomus</span>
                    </div>
                  </div>
                  <span className="support-pay-btn-arrow">→</span>
                </div>
              </button>

              {processing && (
                <div className="support-processing">
                  <div className="support-processing-spinner" />
                  <span>
                    {selectedMethod === 'crypto'
                      ? 'جاري تحويلك إلى بوابة الدفع كربتوموس...'
                      : 'جاري تحضير نافذة الدفع الآمنة من Paddle...'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* إشعارات نجاح/فشل الدفع */}
          {toast && (
            <div className={`support-toast support-toast--${toast.type}`}>
              <span>{toast.message}</span>
              <button className="support-toast-close" onClick={() => setToast(null)}>✕</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportDev;