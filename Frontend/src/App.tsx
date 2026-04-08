import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { 
  MessageCircle, 
  PlusSquare, 
  X,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  updateDoc, 
  doc, 
  limit,
  increment
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { useFirebase, FirebaseProvider } from './components/FirebaseProvider';
import { StoryViewer } from './components/StoryViewer';
import { Layout } from './components/Layout';
import { ProfileView } from './components/ProfileView';
import { SearchView } from './components/SearchView';
import { ChatView } from './components/ChatView';
import { FollowRequestsView } from './components/FollowRequestsView';
import { Post, Story, UserProfile } from './types';
import { Link } from 'react-router-dom';
import { PostCard } from './components/PostCard';

const HomeFeed = () => {
  const { user, userProfile } = useFirebase();
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<UserProfile[]>([]);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);
  const [selectedStoryUser, setSelectedStoryUser] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });

    const storiesQuery = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
    const unsubscribeStories = onSnapshot(storiesQuery, (snapshot) => {
      setStories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Story)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'stories');
    });

    const usersQuery = query(collection(db, 'users'), limit(5));
    const unsubscribeUsers = onSnapshot(usersQuery, (snapshot) => {
      setSuggestedUsers(snapshot.docs
        .map(doc => doc.data() as UserProfile)
        .filter(u => u.uid !== user.uid)
      );
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    return () => {
      unsubscribePosts();
      unsubscribeStories();
      unsubscribeUsers();
    };
  }, [user]);

  const handleCreateStory = async () => {
    const imageUrl = `https://picsum.photos/seed/${Math.random()}/1080/1920`;
    if (!user || !userProfile) return;

    try {
      await addDoc(collection(db, 'stories'), {
        userId: user.uid,
        username: userProfile.username,
        userPhoto: userProfile.photo,
        imageUrl,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'stories');
    }
  };

  const handleFollow = async (targetUser: UserProfile) => {
    if (!user) return;
    try {
      if (targetUser.isPrivate) {
        await addDoc(collection(db, 'follow_requests'), {
          fromId: user.uid,
          toId: targetUser.uid,
          status: 'pending',
          createdAt: serverTimestamp()
        });
        alert('Follow request sent!');
      } else {
        await addDoc(collection(db, 'follows'), {
          followerId: user.uid,
          followingId: targetUser.uid,
          createdAt: serverTimestamp()
        });
        await updateDoc(doc(db, 'users', targetUser.uid), { followersCount: increment(1) });
        await updateDoc(doc(db, 'users', user.uid), { followingCount: increment(1) });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const groupedStories = stories.reduce((acc, story) => {
    if (!acc[story.userId]) {
      acc[story.userId] = [];
    }
    acc[story.userId].push(story);
    return acc;
  }, {} as Record<string, Story[]>);

  const storyUsers = Object.keys(groupedStories);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
      <div className="lg:col-span-2 space-y-10">
        {/* Stories */}
        <div className="flex gap-5 overflow-x-auto scrollbar-hide pb-2">
          <button 
            onClick={handleCreateStory}
            className="flex flex-col items-center gap-3 flex-shrink-0 group"
          >
            <div className="size-20 rounded-[2rem] border-2 border-dashed border-slate-200 flex items-center justify-center group-hover:border-indigo-500 transition-all group-hover:bg-indigo-50/50">
              <PlusSquare className="size-7 text-slate-300 group-hover:text-indigo-500 transition-colors" />
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Post Story</span>
          </button>

          {storyUsers.map((userId) => {
            const userStories = groupedStories[userId];
            const firstStory = userStories[0];
            return (
              <div key={userId} className="flex flex-col items-center gap-3 flex-shrink-0">
                <button 
                  onClick={() => {
                    setSelectedStoryUser(userId);
                    setSelectedStoryIndex(0);
                    setShowStoryViewer(true);
                  }}
                  className="size-20 rounded-[2rem] p-1 bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600 active:scale-95 transition-transform"
                >
                  <div className="size-full rounded-[1.8rem] p-0.5 bg-white">
                    <img 
                      src={firstStory.userPhoto} 
                      alt={firstStory.username} 
                      className="size-full rounded-[1.6rem] object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </button>
                <Link to={`/profile/${userId}`} className="text-[10px] font-black text-slate-500 uppercase tracking-widest truncate w-20 text-center hover:text-indigo-600 transition-colors">
                  {firstStory.username}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Feed */}
        <div className="space-y-12">
          {posts.map(post => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      </div>

      {/* Right Sidebar - Suggestions */}
      <div className="hidden lg:block space-y-10 sticky top-10 h-fit">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 tracking-tight font-display text-lg">Discover People</h3>
            <Link to="/search" className="text-xs font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-widest">See All</Link>
          </div>
          
          <div className="space-y-6">
            {suggestedUsers.map(u => (
              <div key={u.uid} className="flex items-center gap-4 group">
                <Link to={`/profile/${u.uid}`} className="flex items-center gap-4 flex-1 overflow-hidden group/link">
                  <div className="size-12 rounded-2xl p-0.5 bg-slate-50 group-hover/link:bg-indigo-50 transition-colors">
                    <img 
                      src={u.photo} 
                      alt={u.username} 
                      className="size-full rounded-[0.9rem] object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-black text-slate-900 truncate tracking-tight">@{u.username}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">{u.name}</p>
                  </div>
                </Link>
                <button 
                  onClick={() => handleFollow(u)}
                  className="px-4 py-2 bg-slate-50 text-indigo-600 rounded-xl text-xs font-black hover:bg-indigo-600 hover:text-white transition-all uppercase tracking-widest"
                >
                  {u.isPrivate ? 'Request' : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="px-8 text-[10px] text-slate-300 uppercase tracking-[0.3em] font-black leading-loose">
          © 2026 VIBE SOCIAL<br/>FROM GOOGLE AI STUDIO
        </div>
      </div>

      <AnimatePresence>
        {showStoryViewer && selectedStoryUser && (
          <StoryViewer 
            stories={groupedStories[selectedStoryUser]} 
            initialIndex={selectedStoryIndex}
            onClose={() => {
              setShowStoryViewer(false);
              setSelectedStoryUser(null);
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const AppContent = () => {
  const { user, userProfile, loading, signIn } = useFirebase();
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [newPostCaption, setNewPostCaption] = useState('');
  const [newPostImageUrl, setNewPostImageUrl] = useState('');

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile || !newPostImageUrl) return;

    try {
      await addDoc(collection(db, 'posts'), {
        userId: user.uid,
        username: userProfile.username,
        userPhoto: userProfile.photo,
        imageUrl: newPostImageUrl,
        caption: newPostCaption,
        likes: [],
        createdAt: serverTimestamp()
      });
      setNewPostCaption('');
      setNewPostImageUrl('');
      setIsCreatingPost(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="size-16 bg-indigo-100 rounded-3xl" />
          <div className="h-4 w-32 bg-slate-200 rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fafafa] p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 20 }}
          className="max-w-md w-full bg-white p-12 rounded-[4rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] text-center space-y-12 border border-slate-100 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500" />
          
          <div className="relative group mx-auto w-fit">
            <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full group-hover:bg-indigo-500/30 transition-all" />
            <div className="relative size-32 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-indigo-200 rotate-6 group-hover:rotate-0 transition-transform duration-500">
              <MessageCircle className="size-16 text-white -rotate-6 group-hover:rotate-0 transition-transform duration-500" />
            </div>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-7xl font-black text-slate-900 tracking-tighter font-display">vibe.</h1>
            <p className="text-slate-500 font-medium text-xl">Your world, in real-time.</p>
          </div>

          <div className="space-y-6">
            <button 
              onClick={signIn}
              className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-lg hover:bg-black transition-all shadow-2xl shadow-slate-200 active:scale-[0.98] flex items-center justify-center gap-4 group"
            >
              <img src="https://www.google.com/favicon.ico" className="size-6 grayscale invert group-hover:grayscale-0 group-hover:invert-0 transition-all" alt="" />
              Continue with Google
            </button>
            <div className="flex items-center justify-center gap-2">
              <div className="h-px w-8 bg-slate-100" />
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">
                Secure & Private
              </p>
              <div className="h-px w-8 bg-slate-100" />
            </div>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 flex gap-12"
        >
          {['Connect', 'Share', 'Vibe'].map(word => (
            <span key={word} className="text-xs font-black text-slate-300 uppercase tracking-[0.4em]">{word}</span>
          ))}
        </motion.div>
      </div>
    );
  }

  return (
    <Router>
      <Layout onCreatePost={() => setIsCreatingPost(true)}>
        <Routes>
          <Route path="/" element={<HomeFeed />} />
          <Route path="/search" element={<SearchView />} />
          <Route path="/messages" element={<ChatView />} />
          <Route path="/profile/:uid" element={<ProfileView />} />
          <Route path="/requests" element={<FollowRequestsView />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>

      <AnimatePresence>
        {isCreatingPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">Create New Post</h3>
                <button onClick={() => setIsCreatingPost(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="size-6" />
                </button>
              </div>
              <form onSubmit={handleCreatePost} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Image URL</label>
                  <div className="relative">
                    <input 
                      type="url" 
                      placeholder="https://images.unsplash.com/..."
                      value={newPostImageUrl}
                      onChange={(e) => setNewPostImageUrl(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      required
                    />
                    <ImageIcon className="absolute right-6 top-4 size-6 text-slate-300" />
                  </div>
                  <button 
                    type="button"
                    onClick={() => setNewPostImageUrl(`https://picsum.photos/seed/${Math.random()}/1080/1080`)}
                    className="text-[10px] text-indigo-600 font-bold hover:underline uppercase tracking-widest"
                  >
                    Generate Random Image
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Caption</label>
                  <textarea 
                    placeholder="What's on your mind?"
                    value={newPostCaption}
                    onChange={(e) => setNewPostCaption(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px] resize-none transition-all"
                    required
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95"
                >
                  Share Post
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Router>
  );
};

export default function App() {
  return (
    <FirebaseProvider>
      <AppContent />
    </FirebaseProvider>
  );
}
