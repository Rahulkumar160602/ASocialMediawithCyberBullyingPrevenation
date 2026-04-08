import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Search, PlusSquare, MessageCircle, User as UserIcon, LogOut, Database, Users, Bell } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';
import { cn } from '../lib/utils';
import { seedRandomPosts, seedRandomUsers } from '../lib/seed';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

export const Layout: React.FC<{ children: React.ReactNode; onCreatePost: () => void }> = ({ children, onCreatePost }) => {
  const { user, userProfile, logout } = useFirebase();
  const navigate = useNavigate();
  const [requestCount, setRequestCount] = React.useState(0);

  React.useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'follow_requests'),
      where('toId', '==', user.uid),
      where('status', '==', 'pending')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRequestCount(snapshot.size);
    });
    return () => unsubscribe();
  }, [user]);

  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Search', path: '/search' },
    { icon: PlusSquare, label: 'Create', onClick: onCreatePost },
    { icon: Bell, label: 'Requests', path: '/requests', badge: requestCount },
    { icon: MessageCircle, label: 'Messages', path: '/messages' },
    { icon: UserIcon, label: 'Profile', path: `/profile/${user?.uid}` },
    { icon: LogOut, label: 'Logout', onClick: logout, color: 'text-rose-500' },
  ];

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Desktop Sidebar */}
      <nav className="fixed top-0 left-0 bottom-0 w-20 lg:w-80 bg-white border-r border-slate-100 z-40 hidden md:flex flex-col py-12 lg:px-10 overflow-y-auto scrollbar-hide">
        <div className="flex items-center gap-4 mb-16 lg:w-full px-2">
          <div className="size-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-200 rotate-6 group cursor-pointer hover:rotate-0 transition-transform duration-500">
            <MessageCircle className="size-7 text-white -rotate-6 group-hover:rotate-0 transition-transform duration-500" />
          </div>
          <span className="hidden lg:block text-3xl font-black text-slate-900 tracking-tighter font-display">vibe.</span>
        </div>

        <div className="flex flex-col gap-3 lg:w-full">
          {navItems.map((item) => (
            item.path ? (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center gap-5 p-4 rounded-2xl transition-all group lg:w-full",
                  isActive 
                    ? "bg-indigo-600 text-white shadow-2xl shadow-indigo-200 scale-[1.02]" 
                    : "text-slate-400 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <item.icon className={cn("size-6 transition-transform group-hover:scale-110", isActive && "fill-white/20")} />
                      {item.badge > 0 && (
                        <div className="absolute -top-2 -right-2 size-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                          {item.badge}
                        </div>
                      )}
                    </div>
                    <span className={cn("hidden lg:block font-bold tracking-tight text-base", isActive ? "text-white" : "")}>{item.label}</span>
                  </>
                )}
              </NavLink>
            ) : (
              <button
                key={item.label}
                onClick={item.onClick}
                className="flex items-center gap-5 p-4 rounded-2xl transition-all group lg:w-full text-slate-400 hover:bg-slate-50 hover:text-slate-900"
              >
                <item.icon className="size-6 transition-transform group-hover:scale-110" />
                <span className="hidden lg:block font-bold tracking-tight text-base">{item.label}</span>
              </button>
            )
          ))}
        </div>

        <div className="mt-auto lg:w-full space-y-4">
          <div className="p-5 rounded-[2rem] bg-slate-50 hidden lg:block border border-slate-100">
            <div className="flex items-center gap-4 mb-4">
              <div className="size-12 rounded-2xl p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500">
                <img src={userProfile?.photo} alt="" className="size-full rounded-[0.9rem] object-cover border-2 border-white" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-black text-slate-900 truncate tracking-tight">{userProfile?.name}</p>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest truncate">@{userProfile?.username}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white p-2 rounded-xl text-center border border-slate-100">
                <p className="text-xs font-black text-slate-900">{userProfile?.followersCount || 0}</p>
                <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">Fans</p>
              </div>
              <div className="bg-white p-2 rounded-xl text-center border border-slate-100">
                <p className="text-xs font-black text-slate-900">{userProfile?.followingCount || 0}</p>
                <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">Vibing</p>
              </div>
            </div>
          </div>
          
          <button 
            onClick={logout}
            className="flex items-center gap-5 p-4 rounded-2xl transition-all group lg:w-full text-rose-500 hover:bg-rose-50"
          >
            <LogOut className="size-6 transition-transform group-hover:scale-110" />
            <span className="hidden lg:block font-bold tracking-tight text-base">Logout</span>
          </button>

          {(user?.email === 'vu.241fa04624@gmail.com' || user?.email === 'rajdev2k5@gmail.com') && (
            <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
              <button 
                onClick={seedRandomUsers}
                className="flex items-center gap-5 p-4 rounded-2xl transition-all group lg:w-full text-indigo-600 hover:bg-indigo-50"
              >
                <Users className="size-6 transition-transform group-hover:scale-110" />
                <span className="hidden lg:block font-bold tracking-tight text-base">Seed Users</span>
              </button>
              <button 
                onClick={seedRandomPosts}
                className="flex items-center gap-5 p-4 rounded-2xl transition-all group lg:w-full text-amber-600 hover:bg-amber-50"
              >
                <Database className="size-6 transition-transform group-hover:scale-110" />
                <span className="hidden lg:block font-bold tracking-tight text-base">Seed Posts</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 z-40 flex md:hidden items-center justify-around py-4 px-2 rounded-t-[2rem] shadow-2xl overflow-x-auto scrollbar-hide">
        {navItems.map((item) => (
          item.path ? (
            <NavLink
              key={item.label}
              to={item.path}
              className={({ isActive }) => cn(
                "p-3 rounded-2xl transition-all relative flex-shrink-0",
                isActive ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "text-slate-400"
              )}
            >
              <item.icon className="size-6" />
              {item.badge > 0 && (
                <div className="absolute top-2 right-2 size-4 bg-rose-500 text-white text-[8px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                  {item.badge}
                </div>
              )}
            </NavLink>
          ) : (
            <button
              key={item.label}
              onClick={item.onClick}
              className={cn("p-3 rounded-2xl flex-shrink-0", item.color || "text-slate-400")}
            >
              <item.icon className="size-6" />
            </button>
          )
        ))}
      </nav>

      {/* Main Content Area */}
      <main className="md:pl-20 lg:pl-72 pb-24 md:pb-0">
        <div className="max-w-5xl mx-auto py-10 px-6">
          {children}
        </div>
      </main>
    </div>
  );
};
