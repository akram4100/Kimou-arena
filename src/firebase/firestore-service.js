// src/firebase/firestore-service.js
import { db } from './config';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  addDoc
} from 'firebase/firestore';
import { 
  getStorage, 
  ref, 
  uploadBytesResumable, 
  getDownloadURL,
  deleteObject 
} from 'firebase/storage';

const storage = getStorage();

// ==================== دوال مساعدة للصور ====================

// توليد صورة افتراضية
const getDefaultAvatar = (name = 'User') => {
  const encodedName = encodeURIComponent(name.substring(0, 2));
  return `https://ui-avatars.com/api/?background=8B5CF6&color=fff&size=150&rounded=true&bold=true&font-size=0.33&name=${encodedName}`;
};

// التحقق من صحة الملف
const isValidImageFile = (file) => {
  if (!file) return false;
  const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
  return validTypes.includes(file.type);
};

// ==================== دوال رفع الصور ====================

/**
 * رفع صورة إلى Firebase Storage
 * @param {File} file - ملف الصورة
 * @param {string} path - المسار
 * @param {Function} onProgress - تتبع التقدم
 * @returns {Promise<string>} - رابط الصورة
 */
export const uploadImage = async (file, path, onProgress) => {
  if (!isValidImageFile(file)) {
    throw new Error('نوع الملف غير مدعوم. يرجى اختيار صورة من نوع JPG, PNG, أو GIF');
  }

  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    throw new Error('حجم الصورة كبير جداً. الحد الأقصى 5MB');
  }

  return new Promise((resolve, reject) => {
    try {
      const storageRef = ref(storage, path);
      const uploadTask = uploadBytesResumable(storageRef, file);
      
      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          if (onProgress && typeof onProgress === 'function') {
            onProgress(Math.round(progress));
          }
        },
        (error) => {
          console.error('Upload error:', error);
          if (error.code === 'storage/unauthorized') {
            reject(new Error('غير مصرح بالرفع. يرجى تسجيل الدخول مرة أخرى'));
          } else if (error.code === 'storage/canceled') {
            reject(new Error('تم إلغاء الرفع'));
          } else {
            reject(new Error('فشل رفع الصورة. يرجى المحاولة مرة أخرى'));
          }
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (error) {
            reject(new Error('فشل الحصول على رابط الصورة'));
          }
        }
      );
    } catch (error) {
      reject(new Error('فشل بدء عملية الرفع'));
    }
  });
};

/**
 * تحديث صورة الأفتار
 */
export const updateUserAvatar = async (userId, file, onProgress) => {
  if (!userId) {
    throw new Error('معرف المستخدم مطلوب');
  }
  
  if (!file) {
    return getDefaultAvatar();
  }

  try {
    const fileExtension = file.name.split('.').pop();
    const fileName = `avatar_${Date.now()}.${fileExtension}`;
    const path = `users/${userId}/avatars/${fileName}`;
    
    const avatarUrl = await uploadImage(file, path, onProgress);
    
    // تحديث في Firestore
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      avatar: avatarUrl,
      updatedAt: new Date().toISOString()
    });
    
    return avatarUrl;
  } catch (error) {
    console.error('Error updating avatar:', error);
    return getDefaultAvatar();
  }
};

/**
 * تحديث صورة الغلاف
 */
export const updateUserCover = async (userId, file, onProgress) => {
  if (!userId || !file) {
    return null;
  }

  try {
    const fileExtension = file.name.split('.').pop();
    const fileName = `cover_${Date.now()}.${fileExtension}`;
    const path = `users/${userId}/covers/${fileName}`;
    
    const coverUrl = await uploadImage(file, path, onProgress);
    
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      cover: coverUrl,
      updatedAt: new Date().toISOString()
    });
    
    return coverUrl;
  } catch (error) {
    console.error('Error updating cover:', error);
    return null;
  }
};

/**
 * حذف صورة
 */
export const deleteImage = async (imageUrl) => {
  if (!imageUrl) return;
  
  try {
    const imageRef = ref(storage, imageUrl);
    await deleteObject(imageRef);
    return true;
  } catch (error) {
    console.error('Error deleting image:', error);
    return false;
  }
};

// ==================== دوال المستخدمين ====================

/**
 * إنشاء مستخدم جديد
 */
export const createUser = async (userId, userData) => {
  if (!userId) {
    throw new Error('معرف المستخدم مطلوب');
  }

  try {
    const userRef = doc(db, 'users', userId);
    const defaultAvatar = getDefaultAvatar(userData.name || userData.gamertag);
    
    const userToSave = {
      uid: userId,
      name: userData.name || userData.gamertag,
      gamertag: userData.gamertag,
      email: userData.email || '',
      avatar: userData.avatar || defaultAvatar,
      cover: userData.cover || null,
      age: userData.age || null,
      country: userData.country || '🇪🇬 مصر',
      level: userData.level || 'Intermediate',
      bio: userData.bio || '',
      totalPoints: 0,
      tournaments: [],
      friends: [],
      achievements: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      settings: {
        language: 'ar',
        darkMode: true,
        notifications: true
      }
    };
    
    await setDoc(userRef, userToSave);
    return { success: true, userId, user: userToSave };
  } catch (error) {
    console.error('Error creating user:', error);
    throw new Error('فشل إنشاء المستخدم: ' + error.message);
  }
};

/**
 * الحصول على بيانات مستخدم
 */
export const getUser = async (userId) => {
  if (!userId) return null;
  
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return { id: userSnap.id, ...userSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting user:', error);
    return null;
  }
};

/**
 * الحصول على مستخدم بواسطة المعرف
 */
export const getUserByGamertag = async (gamertag) => {
  if (!gamertag) return null;
  
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('gamertag', '==', gamertag));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const doc = querySnapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting user by gamertag:', error);
    return null;
  }
};

/**
 * تحديث بيانات مستخدم
 */
export const updateUser = async (userId, userData) => {
  if (!userId) {
    throw new Error('معرف المستخدم مطلوب');
  }

  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      ...userData,
      updatedAt: new Date().toISOString()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

/**
 * التحقق من وجود معرف
 */
export const checkGamertagExists = async (gamertag) => {
  if (!gamertag) return false;
  
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('gamertag', '==', gamertag));
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking gamertag:', error);
    return false;
  }
};

// ==================== دوال البطولات ====================

/**
 * إنشاء بطولة جديدة
 */
export const createTournament = async (tournamentId, tournamentData) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    await setDoc(tournamentRef, {
      ...tournamentData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      participants: tournamentData.participants || [],
      winner: tournamentData.winner || null,
      status: tournamentData.status || 'upcoming',
      matches: tournamentData.matches || []
    });
    return { success: true, tournamentId };
  } catch (error) {
    console.error('Error creating tournament:', error);
    throw error;
  }
};

/**
 * الحصول على بيانات بطولة
 */
export const getTournament = async (tournamentId) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    const tournamentSnap = await getDoc(tournamentRef);
    if (tournamentSnap.exists()) {
      return { id: tournamentSnap.id, ...tournamentSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting tournament:', error);
    return null;
  }
};

/**
 * الحصول على جميع البطولات
 */
export const getAllTournaments = async () => {
  try {
    const tournamentsRef = collection(db, 'tournaments');
    const q = query(tournamentsRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting tournaments:', error);
    return [];
  }
};

/**
 * إضافة مشارك للبطولة
 */
export const addParticipant = async (tournamentId, userId) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    const tournament = await getTournament(tournamentId);
    
    if (tournament && !tournament.participants?.includes(userId)) {
      const newParticipants = [...(tournament.participants || []), userId];
      await updateDoc(tournamentRef, { 
        participants: newParticipants,
        currentPlayers: newParticipants.length,
        updatedAt: new Date().toISOString()
      });
      
      const userRef = doc(db, 'users', userId);
      const user = await getUser(userId);
      if (user && !user.tournaments?.includes(tournamentId)) {
        const userTournaments = [...(user.tournaments || []), tournamentId];
        await updateDoc(userRef, { tournaments: userTournaments });
      }
    }
    return { success: true };
  } catch (error) {
    console.error('Error adding participant:', error);
    throw error;
  }
};

/**
 * تحديث الفائز بالبطولة
 */
export const updateTournamentWinner = async (tournamentId, winnerId) => {
  try {
    const tournamentRef = doc(db, 'tournaments', tournamentId);
    await updateDoc(tournamentRef, { 
      winner: winnerId,
      status: 'completed',
      endDate: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    
    await addPointsToPlayer(tournamentId, winnerId, 500);
    return { success: true };
  } catch (error) {
    console.error('Error updating tournament winner:', error);
    throw error;
  }
};

// ==================== دوال المباريات ====================

export const createMatch = async (matchData) => {
  try {
    const matchesRef = collection(db, 'matches');
    const docRef = await addDoc(matchesRef, {
      ...matchData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      score_1: matchData.score_1 || 0,
      score_2: matchData.score_2 || 0,
      winner: matchData.winner || null,
      status: matchData.status || 'scheduled'
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating match:', error);
    throw error;
  }
};

export const updateMatchScore = async (matchId, score1, score2) => {
  try {
    const matchRef = doc(db, 'matches', matchId);
    const winner = score1 > score2 ? 'player_1' : (score2 > score1 ? 'player_2' : null);
    
    await updateDoc(matchRef, {
      score_1: score1,
      score_2: score2,
      winner: winner,
      status: 'completed',
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return { success: true, winner };
  } catch (error) {
    console.error('Error updating match score:', error);
    throw error;
  }
};

// ==================== دوال النقاط والترتيب ====================

export const addPointsToPlayer = async (tournamentId, userId, points) => {
  try {
    const pointsRef = doc(db, 'tournament_points', `${tournamentId}_${userId}`);
    const pointsDoc = await getDoc(pointsRef);
    
    let currentPoints = 0;
    if (pointsDoc.exists()) {
      currentPoints = pointsDoc.data().points || 0;
    }
    
    await setDoc(pointsRef, {
      tournamentId,
      userId,
      points: currentPoints + points,
      updatedAt: new Date().toISOString()
    });
    
    const userRef = doc(db, 'users', userId);
    const user = await getUser(userId);
    if (user) {
      const totalPoints = (user.totalPoints || 0) + points;
      await updateDoc(userRef, { totalPoints });
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error adding points to player:', error);
    throw error;
  }
};

export const getLeaderboard = async (tournamentId) => {
  try {
    const pointsRef = collection(db, 'tournament_points');
    const q = query(
      pointsRef, 
      where('tournamentId', '==', tournamentId),
      orderBy('points', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const leaderboard = [];
    
    for (const doc of querySnapshot.docs) {
      const data = doc.data();
      const user = await getUser(data.userId);
      leaderboard.push({
        userId: data.userId,
        points: data.points,
        name: user?.name || data.userId,
        gamertag: user?.gamertag || data.userId,
        level: user?.level || 'Beginner',
        avatar: user?.avatar || getDefaultAvatar(user?.name),
        country: user?.country || '🌍'
      });
    }
    
    return leaderboard;
  } catch (error) {
    console.error('Error getting leaderboard:', error);
    return [];
  }
};

export const getUserTournaments = async (userId) => {
  try {
    const user = await getUser(userId);
    if (!user || !user.tournaments || user.tournaments.length === 0) {
      return [];
    }
    
    const tournaments = [];
    for (const tournamentId of user.tournaments) {
      const tournament = await getTournament(tournamentId);
      if (tournament) {
        tournaments.push(tournament);
      }
    }
    
    return tournaments;
  } catch (error) {
    console.error('Error getting user tournaments:', error);
    return [];
  }
};

// ==================== دوال الإنجازات ====================

export const addAchievement = async (userId, achievement) => {
  try {
    const achievementsRef = collection(db, 'achievements');
    await addDoc(achievementsRef, {
      userId,
      ...achievement,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    });
    
    const userRef = doc(db, 'users', userId);
    const user = await getUser(userId);
    const userAchievements = [...(user.achievements || []), achievement.id];
    await updateDoc(userRef, { achievements: userAchievements });
    
    return { success: true };
  } catch (error) {
    console.error('Error adding achievement:', error);
    throw error;
  }
};

export const getUserAchievements = async (userId) => {
  try {
    const achievementsRef = collection(db, 'achievements');
    const q = query(achievementsRef, where('userId', '==', userId), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting achievements:', error);
    return [];
  }
};