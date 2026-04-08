import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  doc, 
  getDoc, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  serverTimestamp,
  increment,
  updateDoc,
  getDocs
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from './FirebaseProvider';
import { UserProfile, Post } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { PostCard } from './PostCard';
import { 
  Settings, 
  Grid, 
  Bookmark, 
  UserPlus, 
  UserMinus, 
  X,
  Heart,
  MessageCircle,
  Send,
  LogOut
} from 'lucide-react';
import { cn } from '../lib/utils';

export const ProfileView = () => {
  const { uid } = useParams();
  const navigate = useNavigate();
  const { user, userProfile: currentUserProfile, logout } = useFirebase();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [followDocId, setFollowDocId] = useState<string | null>(null);
  const [requestDocId, setRequestDocId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    if (!uid) return;

    const fetchProfile = async () => {
      try {
        const docRef = doc(db, 'users', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        }
      } catch (error) {
        console.error(error);
      }
    };

    const postsQuery = query(collection(db, 'posts'), where('userId', '==', uid));
    const unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
      setLoading(false);
    });

    fetchProfile();
    return () => unsubscribePosts();
  }, [uid]);

  useEffect(() => {
    if (!user || !uid || user.uid === uid) return;

    const followQuery = query(
      collection(db, 'follows'),
      where('followerId', '==', user.uid),
      where('followingId', '==', uid)
    );

    const unsubscribeFollow = onSnapshot(followQuery, (snapshot) => {
      setIsFollowing(!snapshot.empty);
      if (!snapshot.empty) {
        setFollowDocId(snapshot.docs[0].id);
      } else {
        setFollowDocId(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'follows');
    });

    return () => unsubscribeFollow();
  }, [user, uid]);

  useEffect(() => {
    if (!user || !uid || user.uid === uid) return;

    const requestQuery = query(
      collection(db, 'follow_requests'),
      where('fromId', '==', user.uid),
      where('toId', '==', uid),
      where('status', '==', 'pending')
    );

    const unsubscribeRequest = onSnapshot(requestQuery, (snapshot) => {
      setHasPendingRequest(!snapshot.empty);
      if (!snapshot.empty) {
        setRequestDocId(snapshot.docs[0].id);
      } else {
        setRequestDocId(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'follow_requests');
    });

    return () => unsubscribeRequest();
  }, [user, uid]);

  const handleFollow = async () => {
    if (!user || !uid || !profile || !currentUserProfile) return;

    try {
      if (isFollowing && followDocId) {
        await deleteDoc(doc(db, 'follows', followDocId));
        await updateDoc(doc(db, 'users', uid), { 
          followersCount: increment(profile.followersCount > 0 ? -1 : 0) 
        });
        await updateDoc(doc(db, 'users', user.uid), { 
          followingCount: increment(currentUserProfile.followingCount > 0 ? -1 : 0) 
        });
      } else if (hasPendingRequest && requestDocId) {
        await deleteDoc(doc(db, 'follow_requests', requestDocId));
      } else {
        if (profile.isPrivate) {
          await addDoc(collection(db, 'follow_requests'), {
            fromId: user.uid,
            toId: uid,
            status: 'pending',
            createdAt: serverTimestamp()
          });
        } else {
          await addDoc(collection(db, 'follows'), {
            followerId: user.uid,
            followingId: uid,
            createdAt: serverTimestamp()
          });
          await updateDoc(doc(db, 'users', uid), { 
            followersCount: increment(1) 
          });
          await updateDoc(doc(db, 'users', user.uid), { 
            followingCount: increment(1) 
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleMessage = async () => {
    if (!user || !currentUserProfile || !profile || !uid) return;
    try {
      const chatsRef = collection(db, 'chats');
      const q = query(chatsRef, where('participants', 'array-contains', user.uid));
      const snapshot = await getDocs(q);
      
      let existingChatId = null;
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.participants.includes(uid)) {
          existingChatId = doc.id;
        }
      });

      if (existingChatId) {
        navigate('/messages');
        return;
      }

      await addDoc(chatsRef, {
        participants: [user.uid, uid],
        participantsData: {
          [user.uid]: { name: currentUserProfile.name, username: currentUserProfile.username, photo: currentUserProfile.photo },
          [uid]: { name: profile.name, username: profile.username, photo: profile.photo }
        },
        lastMessage: 'Started a conversation',
        lastMessageTime: serverTimestamp(),
        createdAt: serverTimestamp()
      });

      navigate('/messages');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
    }
  };

  const [isEditing, setIsEditing] = useState(false);
  const [newBio, setNewBio] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhoto, setNewPhoto] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    if (profile) {
      setNewBio(profile.bio || '');
      setNewName(profile.name || '');
      setNewPhoto(profile.photo || '');
      setIsPrivate(profile.isPrivate || false);
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name: newName,
        bio: newBio,
        photo: newPhoto,
        isPrivate: isPrivate
      });
      setIsEditing(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'users');
    }
  };

  if (loading) return <div className="animate-pulse h-96 bg-white rounded-3xl" />;
  if (!profile) return <div>User not found</div>;

  const isOwnProfile = user?.uid === uid;

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center gap-10 md:gap-16">
        <div className="relative group">
          <div className="size-40 md:size-52 rounded-[3.5rem] p-1.5 bg-gradient-to-tr from-indigo-500 via-purple-500 to-rose-500 shadow-2xl shadow-indigo-200/50">
            <div className="size-full rounded-[3.2rem] p-1 bg-white">
              <img 
                src={profile.photo} 
                alt={profile.username} 
                className="size-full rounded-[3rem] object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-8 text-center md:text-left">
          <div className="space-y-2">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter font-display">@{profile.username}</h2>
              {isOwnProfile && (
                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="px-6 py-2.5 bg-white border border-slate-200 text-slate-900 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2"
                  >
                    <Settings className="size-4" /> Edit Profile
                  </button>
                  <button 
                    onClick={logout}
                    className="px-6 py-2.5 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-100 transition-all flex items-center gap-2"
                  >
                    <LogOut className="size-4" /> Logout
                  </button>
                </div>
              )}
              {!isOwnProfile && (
                <button 
                  onClick={handleFollow}
                  className={cn(
                    "px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2",
                    isFollowing 
                      ? "bg-slate-100 text-slate-900 hover:bg-slate-200" 
                      : hasPendingRequest
                        ? "bg-amber-100 text-amber-700"
                        : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-100"
                  )}
                >
                  {isFollowing ? (
                    <><UserMinus className="size-4" /> Unfollow</>
                  ) : hasPendingRequest ? (
                    <><X className="size-4" /> Requested</>
                  ) : (
                    <><UserPlus className="size-4" /> Follow</>
                  )}
                </button>
              )}
              {!isOwnProfile && (
                <button 
                  onClick={handleMessage}
                  className="px-8 py-3 bg-white border border-slate-200 text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  <Send className="size-4" /> Message
                </button>
              )}
            </div>
            <p className="text-xl font-bold text-slate-400 font-display">{profile.name}</p>
          </div>

          <div className="flex justify-center md:justify-start gap-12">
            <Stat label="posts" value={posts.length} />
            <Stat label="followers" value={profile.followersCount || 0} />
            <Stat label="following" value={profile.followingCount || 0} />
          </div>

          <div className="max-w-md">
            <p className="text-slate-600 leading-relaxed font-medium">{profile.bio || "No bio yet. This user is keeping it mysterious."}</p>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight font-display">Edit Profile</h3>
                <button onClick={() => setIsEditing(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-xl transition-all">
                  <X className="size-6" />
                </button>
              </div>
              <form onSubmit={handleUpdateProfile} className="p-10 space-y-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Profile Photo URL</label>
                  <input 
                    type="url" 
                    value={newPhoto}
                    onChange={(e) => setNewPhoto(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="https://images.unsplash.com/..."
                  />
                  <button 
                    type="button"
                    onClick={() => setNewPhoto(`https://picsum.photos/seed/${Math.random()}/400`)}
                    className="text-[10px] text-indigo-600 font-bold hover:underline uppercase tracking-widest"
                  >
                    Generate Random Avatar
                  </button>
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Full Name</label>
                  <input 
                    type="text" 
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    placeholder="Enter your name"
                    required
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Bio</label>
                  <textarea 
                    value={newBio}
                    onChange={(e) => setNewBio(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px] resize-none transition-all"
                    placeholder="Tell the world about yourself..."
                  />
                </div>
                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <p className="text-sm font-black text-slate-900 tracking-tight">Private Account</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Only approved followers can see your posts</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsPrivate(!isPrivate)}
                    className={cn(
                      "w-12 h-6 rounded-full transition-all relative",
                      isPrivate ? "bg-indigo-600" : "bg-slate-200"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 size-4 bg-white rounded-full transition-all",
                      isPrivate ? "left-7" : "left-1"
                    )} />
                  </button>
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-[0.98]"
                >
                  Save Changes
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="border-t border-slate-100 pt-2">
        <div className="flex justify-center gap-16">
          <TabItem icon={Grid} label="POSTS" active />
          <TabItem icon={Bookmark} label="SAVED" />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-2 md:gap-6">
        {posts.map(post => (
          <motion.div 
            key={post.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -5 }}
            onClick={() => setSelectedPost(post)}
            className="aspect-square bg-slate-100 rounded-[2rem] overflow-hidden cursor-pointer shadow-sm hover:shadow-xl transition-all group relative"
          >
            <img 
              src={post.imageUrl} 
              alt="Post" 
              className="size-full object-cover group-hover:scale-110 transition-transform duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white">
              <div className="flex items-center gap-2">
                <Heart className="size-6 fill-current" />
                <span className="font-black font-display">{post.likes.length}</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="size-6 fill-current" />
                <span className="font-black font-display">0</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Post Modal */}
      <AnimatePresence>
        {selectedPost && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl bg-white rounded-[3rem] overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]"
            >
              <button 
                onClick={() => setSelectedPost(null)}
                className="absolute top-6 right-6 z-10 p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white md:text-slate-400 md:hover:text-slate-600 md:hover:bg-slate-100 rounded-2xl transition-all"
              >
                <X className="size-6" />
              </button>

              <div className="w-full md:w-[60%] bg-black flex items-center justify-center overflow-hidden">
                <img 
                  src={selectedPost.imageUrl} 
                  alt="Post" 
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="w-full md:w-[40%] flex flex-col bg-white overflow-hidden">
                <div className="flex-1 overflow-y-auto">
                  <PostCard post={selectedPost} isModal />
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div className="flex flex-col items-center md:items-start">
    <span className="text-2xl font-black text-slate-900 font-display">{value}</span>
    <span className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">{label}</span>
  </div>
);

const TabItem = ({ icon: Icon, label, active }: any) => (
  <button className={cn(
    "flex items-center gap-3 py-6 border-t-2 transition-all group",
    active ? "border-slate-900 text-slate-900" : "border-transparent text-slate-300 hover:text-slate-500"
  )}>
    <Icon className={cn("size-5 transition-transform group-hover:scale-110", active && "fill-current")} />
    <span className="text-[10px] font-black tracking-[0.2em]">{label}</span>
  </button>
);
