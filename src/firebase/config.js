// firebase/config.js
import { getApps, getApp, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const firebaseConfig = {
  // Use environment variables for Firebase config. Ensure they are set in your .env file.
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

// تهيئة Firebase مرة واحدة فقط
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// تهيئة الخدمات
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// ============= دوال المصادقة (Authentication) =============

// التسجيل باستخدام البريد الإلكتروني وكلمة المرور
export const registerWithEmail = async (
  email,
  password,
  fullName,
  gamertag,
) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    const user = userCredential.user;

    // تحديث الاسم
    await updateProfile(user, { displayName: fullName });

    // حفظ البيانات في Firestore
    await setDoc(doc(db, 'users', user.uid), {
      name: fullName,
      gamertag: gamertag,
      email: email,
      profile_pic: 'https://via.placeholder.com/150',
      level: 'Beginner',
      stats: {
        wins: 0,
        losses: 0,
        total_tournaments: 0,
      },
      createdAt: Timestamp.now(),
      authProvider: 'email',
    });

    return { success: true, user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// تسجيل الدخول باستخدام البريد الإلكتروني وكلمة المرور
export const loginWithEmail = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password,
    );
    return { success: true, user: userCredential.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// التسجيل باستخدام Google
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    // التحقق إذا كان المستخدم موجود في Firestore
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      // إنشاء مستخدم جديد إذا لم يكن موجوداً
      await setDoc(userRef, {
        name: user.displayName,
        gamertag: user.email.split('@')[0],
        email: user.email,
        profile_pic: user.photoURL || 'https://via.placeholder.com/150',
        level: 'Beginner',
        stats: {
          wins: 0,
          losses: 0,
          total_tournaments: 0,
        },
        createdAt: Timestamp.now(),
        authProvider: 'google',
      });
    }

    return { success: true, user };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// تسجيل الخروج
export const logout = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============= دوال المستخدمين (Users) =============

// الحصول على بيانات مستخدم
export const getUserData = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return { success: true, data: { id: userSnap.id, ...userSnap.data() } };
    }
    return { success: false, error: 'المستخدم غير موجود' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// تحديث بيانات مستخدم
export const updateUserData = async (userId, updateData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, updateData);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// تحديث إحصائيات المستخدم
export const updateUserStats = async (userId, isWin) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userData = await getUserData(userId);

    if (userData.success) {
      const newWins = isWin
        ? userData.data.stats.wins + 1
        : userData.data.stats.wins;
      const newLosses = !isWin
        ? userData.data.stats.losses + 1
        : userData.data.stats.losses;

      await updateDoc(userRef, {
        'stats.wins': newWins,
        'stats.losses': newLosses,
      });
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============= دوال البطولات (Tournaments) =============

// إنشاء بطولة جديدة
export const createTournament = async (tournamentData) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentData.id);
    await setDoc(tournamentRef, {
      ...tournamentData,
      createdAt: Timestamp.now(),
      status: tournamentData.status || 'upcoming',
      participants: tournamentData.participants || [],
      winner: null,
    });
    return { success: true, id: tournamentData.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// الحصول على بطولة
export const getTournament = async (tournamentId) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    const tournamentSnap = await getDoc(tournamentRef);

    if (tournamentSnap.exists()) {
      return {
        success: true,
        data: { id: tournamentSnap.id, ...tournamentSnap.data() },
      };
    }
    return { success: false, error: 'البطولة غير موجودة' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// الحصول على جميع البطولات
export const getAllTournaments = async () => {
  try {
    const tournamentsRef = collection(db, 'tournaments');
    const querySnapshot = await getDocs(tournamentsRef);
    const tournaments = [];

    querySnapshot.forEach((doc) => {
      tournaments.push({ id: doc.id, ...doc.data() });
    });

    return { success: true, data: tournaments };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// إضافة مشارك إلى بطولة
export const addParticipant = async (tournamentId, userId) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    const tournament = await getTournament(tournamentId);

    if (tournament.success && !tournament.data.participants.includes(userId)) {
      await updateDoc(tournamentRef, {
        participants: [...tournament.data.participants, userId],
      });

      // تحديث عدد بطولات المستخدم
      const userRef = doc(db, 'users', userId);
      const userData = await getUserData(userId);
      if (userData.success) {
        await updateDoc(userRef, {
          'stats.total_tournaments':
            (userData.data.stats.total_tournaments || 0) + 1,
        });
      }

      return { success: true };
    }
    return { success: false, error: 'المستخدم موجود بالفعل' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============= دوال المباريات (Matches) =============

// إنشاء مباراة
export const createMatch = async (matchData) => {
  try {
    const matchRef = doc(collection(db, 'matches'));
    await setDoc(matchRef, {
      ...matchData,
      score: { player_1_score: 0, player_2_score: 0 },
      status: 'pending',
      winner: null,
      timestamp: Timestamp.now(),
    });
    return { success: true, id: matchRef.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// تحديث نتيجة مباراة
export const updateMatchScore = async (matchId, player1Score, player2Score) => {
  try {
    const matchRef = doc(db, 'matches', matchId);
    const matchSnap = await getDoc(matchRef);

    if (matchSnap.exists()) {
      const matchData = matchSnap.data();
      const winner =
        player1Score > player2Score ? matchData.player_1 : matchData.player_2;

      await updateDoc(matchRef, {
        'score.player_1_score': player1Score,
        'score.player_2_score': player2Score,
        status: 'completed',
        winner: winner,
      });

      // تحديث إحصائيات الفائز
      await updateUserStats(winner, true);

      return { success: true };
    }
    return { success: false, error: 'المباراة غير موجودة' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============= دوال الترتيب (Leaderboard) =============

// تحديث لوحة المتصدرين
export const updateLeaderboard = async (tournamentId, rankings) => {
  try {
    const leaderboardRef = doc(db, 'leaderboards', tournamentId);
    await setDoc(leaderboardRef, {
      rankings: rankings,
      updatedAt: Timestamp.now(),
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// الحصول على لوحة المتصدرين
export const getLeaderboard = async (tournamentId) => {
  try {
    const leaderboardRef = doc(db, 'leaderboards', tournamentId);
    const leaderboardSnap = await getDoc(leaderboardRef);

    if (leaderboardSnap.exists()) {
      return { success: true, data: leaderboardSnap.data() };
    }
    return { success: false, error: 'لا توجد بيانات' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// إضافة نقاط للاعب
export const addPoints = async (tournamentId, playerId, points) => {
  try {
    const leaderboard = await getLeaderboard(tournamentId);
    let rankings = [];

    if (leaderboard.success) {
      rankings = leaderboard.data.rankings;
      const playerIndex = rankings.findIndex((r) => r.player_id === playerId);

      if (playerIndex !== -1) {
        rankings[playerIndex].points += points;
      } else {
        rankings.push({ player_id: playerId, points: points });
      }
    } else {
      rankings = [{ player_id: playerId, points: points }];
    }

    // ترتيب تنازلي
    rankings.sort((a, b) => b.points - a.points);

    await updateLeaderboard(tournamentId, rankings);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============= دوال رفع الصور (Storage) =============

// رفع صورة ملف شخصي
export const uploadProfileImage = async (userId, file) => {
  try {
    const storageRef = ref(storage, `profile_pics/${userId}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    // تحديث رابط الصورة في Firestore
    await updateUserData(userId, { profile_pic: downloadURL });

    return { success: true, url: downloadURL };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export default app;
