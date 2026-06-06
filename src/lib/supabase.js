// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

// ==================== إعدادات Supabase ====================
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase credentials are missing in .env file');
}

// ==================== تهيئة Supabase ====================
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: localStorage,
  },
});

// ==================== دوال المستخدمين ====================

export const getUserByUid = async (uid) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .maybeSingle();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user by UID:', error);
    return null;
  }
};

export const getUserByEmail = async (email) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user by email:', error);
    return null;
  }
};

export const getUserByGamertag = async (gamertag) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('gamertag', gamertag)
      .maybeSingle();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user by gamertag:', error);
    return null;
  }
};

export const createUser = async (userData) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          uid: userData.uid,
          name: userData.name,
          email: userData.email,
          gamertag: userData.gamertag,
          age: userData.age || null,
          country: userData.country || '🇪🇬 مصر',
          level: userData.level || 'Intermediate',
          bio: userData.bio || '',
          avatar: userData.avatar || '',
          cover: userData.cover || '',
          total_points: 0,
          tournaments: [],
          achievements: [],
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error creating user:', error);
    return { success: false, error: error.message };
  }
};

export const updateUser = async (uid, updates) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('uid', uid)
      .select()
      .single();
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error updating user:', error);
    return { success: false, error: error.message };
  }
};

export const checkGamertagExists = async (gamertag) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('gamertag')
      .eq('gamertag', gamertag)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  } catch (error) {
    return false;
  }
};

export const checkEmailExists = async (email) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('email')
      .eq('email', email)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  } catch (error) {
    return false;
  }
};

// ==================== دوال إعادة تعيين كلمة السر ====================

export const sendResetPasswordEmail = async (email) => {
  try {
    const user = await getUserByEmail(email);
    if (!user) {
      return {
        success: false,
        message: '❌ لا يوجد حساب مرتبط بهذا البريد الإلكتروني',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
    return {
      success: true,
      message: '📧 تم إرسال رابط إعادة تعيين كلمة السر إلى بريدك الإلكتروني',
    };
  } catch (error) {
    console.error('Reset password error:', error);
    let message = '❌ حدث خطأ أثناء إرسال رابط إعادة التعيين';
    if (error.message?.includes('rate limit'))
      message = '⏳ عدد المحاولات كبير جداً. انتظر قليلاً';
    return { success: false, message };
  }
};

export const updatePassword = async (newPassword) => {
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return { success: true, message: '✅ تم تغيير كلمة السر بنجاح' };
  } catch (error) {
    let message = '❌ حدث خطأ أثناء تغيير كلمة السر';
    if (error.message?.includes('weak'))
      message = '🔐 كلمة السر ضعيفة. يجب أن تكون 6 أحرف على الأقل';
    return { success: false, message };
  }
};

// ==================== دوال رفع الصور ====================

export const uploadAvatar = async (userId, file, onProgress) => {
  try {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const fileExt = file.name.split('.').pop();
    const path = `avatars/${userId}_${timestamp}_${randomId}.${fileExt}`;

    const { error } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });
    if (error) throw error;

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);
    await updateUser(userId, { avatar: publicUrl });
    if (onProgress) onProgress(100);
    return publicUrl;
  } catch (error) {
    console.error('Error uploading avatar:', error);
    throw error;
  }
};

export const uploadCover = async (userId, file) => {
  try {
    const timestamp = Date.now();
    const fileExt = file.name.split('.').pop();
    const path = `covers/${userId}_${timestamp}.${fileExt}`;

    const { error } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });
    if (error) throw error;

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);
    await updateUser(userId, { cover: publicUrl });
    return publicUrl;
  } catch (error) {
    console.error('Error uploading cover:', error);
    throw error;
  }
};

// ==================== دوال الترتيب ====================

export const getLeaderboard = async (limit = 10) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('uid, name, gamertag, avatar, level, total_points, wins, losses')
      .order('total_points', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  } catch (error) {
    return [];
  }
};

// ==================== دوال البطولات ====================

export const getAllTournaments = async () => {
  try {
    const { data, error } = await supabase
      .from('tournaments')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (error) {
    return [];
  }
};

export const getTournament = async (tournamentId) => {
  try {
    const { data, error } = await supabase
      .from('tournaments')
      .select('*')
      .eq('tournament_id', tournamentId)
      .single();
    if (error) throw error;
    return data;
  } catch (error) {
    return null;
  }
};

// ===== دوال طلب الانضمام بموافقة الإدارة =====
export const requestJoinTournament = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    const participants = tournament.participants || [];
    const approvedPlayers = tournament.approved_players || [];
    const waitingList = tournament.waiting_list || [];

    if (participants.includes(userId) || approvedPlayers.includes(userId)) {
      return { success: false, message: 'أنت مشترك بالفعل' };
    }
    if (waitingList.includes(userId)) {
      return { success: false, message: 'طلبك قيد المراجعة بالفعل' };
    }

    const newWaitingList = [...waitingList, userId];
    const { error } = await supabase
      .from('tournaments')
      .update({
        waiting_list: newWaitingList,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);
    if (error) throw error;

    return {
      success: true,
      message: 'تم إرسال طلب الانضمام. في انتظار موافقة الإدارة',
    };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export const approvePlayer = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    const waitingList = (tournament.waiting_list || []).filter(
      (uid) => uid !== userId,
    );
    const approvedPlayers = [...(tournament.approved_players || []), userId];
    const participants = [...(tournament.participants || []), userId];
    const newCurrentPlayers = (tournament.current_players || 0) + 1;

    const { error } = await supabase
      .from('tournaments')
      .update({
        waiting_list: waitingList,
        approved_players: approvedPlayers,
        participants,
        current_players: newCurrentPlayers,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);
    if (error) throw error;

    return { success: true, message: '✅ تمت الموافقة على اللاعب' };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export const rejectPlayer = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    const waitingList = (tournament.waiting_list || []).filter(
      (uid) => uid !== userId,
    );

    const { error } = await supabase
      .from('tournaments')
      .update({
        waiting_list: waitingList,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);
    if (error) throw error;

    return { success: true, message: '❌ تم رفض اللاعب' };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// ===== دوال الدردشة =====
export const sendChatMessage = async (
  tournamentId,
  userId,
  userName,
  userAvatar,
  message,
  imageUrl,
) => {
  try {
    const { error } = await supabase.from('tournament_chat_messages').insert([
      {
        tournament_id: tournamentId,
        user_id: userId,
        user_name: userName,
        user_avatar: userAvatar,
        message: message || null,
        image_url: imageUrl || null,
        created_at: new Date().toISOString(),
      },
    ]);
    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getChatMessages = async (tournamentId) => {
  try {
    const { data, error } = await supabase
      .from('tournament_chat_messages')
      .select('*')
      .eq('tournament_id', tournamentId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  } catch (error) {
    return [];
  }
};

export const subscribeToChat = (tournamentId, callback) => {
  return supabase
    .channel(`chat-${tournamentId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'tournament_chat_messages',
        filter: `tournament_id=eq.${tournamentId}`,
      },
      (payload) => callback(payload.new),
    )
    .subscribe();
};

export const uploadChatImage = async (file, tournamentId) => {
  try {
    const ext = file.name.split('.').pop();
    const path = `chat/${tournamentId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('tournaments')
      .upload(path, file, { upsert: true });
    if (error) throw error;
    const {
      data: { publicUrl },
    } = supabase.storage.from('tournaments').getPublicUrl(path);
    return publicUrl;
  } catch (error) {
    return null;
  }
};

// ===== دوال الحظر والطرد من الدردشة =====
export const banUserFromChat = async (tournamentId, userId, bannedBy) => {
  try {
    const { error } = await supabase.from('tournament_chat_bans').insert([
      {
        tournament_id: tournamentId,
        user_id: userId,
        banned_by: bannedBy,
        created_at: new Date().toISOString(),
      },
    ]);
    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const unbanUserFromChat = async (tournamentId, userId) => {
  try {
    const { error } = await supabase
      .from('tournament_chat_bans')
      .delete()
      .eq('tournament_id', tournamentId)
      .eq('user_id', userId);
    if (error) throw error;
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const isUserBannedFromChat = async (tournamentId, userId) => {
  try {
    const { data } = await supabase
      .from('tournament_chat_bans')
      .select('id')
      .eq('tournament_id', tournamentId)
      .eq('user_id', userId)
      .maybeSingle();
    return !!data;
  } catch (error) {
    return false;
  }
};

export const getBannedUsers = async (tournamentId) => {
  try {
    const { data } = await supabase
      .from('tournament_chat_bans')
      .select('*')
      .eq('tournament_id', tournamentId);
    return data || [];
  } catch (error) {
    return [];
  }
};

export const removePlayerFromTournament = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');
    const approvedPlayers = (tournament.approved_players || []).filter(
      (uid) => uid !== userId,
    );
    const participants = (tournament.participants || []).filter(
      (uid) => uid !== userId,
    );
    const newCurrentPlayers = Math.max(
      0,
      (tournament.current_players || 0) - 1,
    );
    const { error } = await supabase
      .from('tournaments')
      .update({
        approved_players: approvedPlayers,
        participants,
        current_players: newCurrentPlayers,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);
    if (error) throw error;
    return { success: true, message: '✅ تم طرد اللاعب من البطولة' };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export const addParticipant = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    const participants = tournament.participants || [];
    if (participants.includes(userId)) {
      return { success: false, message: 'أنت مشترك بالفعل' };
    }

    const newParticipants = [...participants, userId];
    const newCurrentPlayers = (tournament.current_players || 0) + 1;

    const { error } = await supabase
      .from('tournaments')
      .update({
        participants: newParticipants,
        current_players: newCurrentPlayers,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);

    if (error) throw error;

    const user = await getUserByUid(userId);
    if (user) {
      const userTournaments = user.tournaments || [];
      if (!userTournaments.includes(tournamentId)) {
        await updateUser(userId, {
          tournaments: [...userTournaments, tournamentId],
        });
      }
    }

    return { success: true, message: 'تم الانضمام إلى البطولة بنجاح' };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export const removeParticipant = async (tournamentId, userId) => {
  try {
    const tournament = await getTournament(tournamentId);
    if (!tournament) throw new Error('Tournament not found');

    const participants = tournament.participants || [];
    if (!participants.includes(userId)) {
      return { success: false, message: 'أنت لست مشتركاً في هذه البطولة' };
    }

    const newParticipants = participants.filter((p) => p !== userId);
    const newCurrentPlayers = (tournament.current_players || 0) - 1;

    const { error } = await supabase
      .from('tournaments')
      .update({
        participants: newParticipants,
        current_players: newCurrentPlayers,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', tournamentId);

    if (error) throw error;

    const user = await getUserByUid(userId);
    if (user?.tournaments) {
      await updateUser(userId, {
        tournaments: user.tournaments.filter((t) => t !== tournamentId),
      });
    }

    return { success: true, message: 'تم الانسحاب من البطولة' };
  } catch (error) {
    return { success: false, message: error.message };
  }
};

export default supabase;
