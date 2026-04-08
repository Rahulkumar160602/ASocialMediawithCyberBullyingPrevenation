import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, limit, startAt, endAt, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { Search, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

export const SearchView = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [suggestions, setSuggestions] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const q = query(collection(db, 'users'), limit(10));
        const snapshot = await getDocs(q);
        setSuggestions(snapshot.docs.map(doc => doc.data() as UserProfile));
      } catch (error) {
        console.error(error);
      }
    };
    fetchSuggestions();
  }, []);

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchTerm.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const q = query(
          collection(db, 'users'),
          orderBy('username_lowercase'),
          startAt(searchTerm.toLowerCase()),
          endAt(searchTerm.toLowerCase() + '\uf8ff'),
          limit(10)
        );
        const snapshot = await getDocs(q);
        setResults(snapshot.docs.map(doc => doc.data() as UserProfile));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="space-y-4">
        <h2 className="text-5xl font-black text-slate-900 tracking-tighter font-display">Discover</h2>
        <p className="text-slate-500 font-medium text-lg">Find and connect with amazing people across the globe.</p>
      </div>

      <div className="relative group">
        <div className="absolute inset-0 bg-indigo-500/10 blur-2xl rounded-[3rem] group-focus-within:bg-indigo-500/20 transition-all" />
        <div className="relative flex items-center bg-white border border-slate-100 rounded-[2.5rem] p-3 shadow-xl shadow-slate-200/50 focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
          <Search className="size-8 text-slate-300 ml-6" />
          <input 
            type="text" 
            placeholder="Search by username or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent border-none focus:ring-0 text-lg font-medium px-6 py-4 placeholder:text-slate-300"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center">
            <div className="size-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="mt-4 text-slate-400 font-bold font-display uppercase tracking-widest">Searching...</p>
          </div>
        ) : results.length > 0 ? (
          results.map((profile) => (
            <motion.div 
              key={profile.uid}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-slate-200/50 transition-all cursor-pointer flex items-center gap-6 group"
            >
              <Link to={`/profile/${profile.uid}`} className="flex items-center gap-6 w-full">
                <div className="relative">
                  <div className="size-20 rounded-[2rem] p-1 bg-gradient-to-tr from-indigo-500 to-purple-500 group-hover:rotate-6 transition-transform">
                    <div className="size-full rounded-[1.8rem] p-1 bg-white">
                      <img 
                        src={profile.photo} 
                        alt={profile.username} 
                        className="size-full rounded-[1.6rem] object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-black text-slate-900 truncate font-display tracking-tight">@{profile.username}</h3>
                  <p className="text-sm font-bold text-slate-400 truncate">{profile.name}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <ArrowRight className="size-6" />
                </div>
              </Link>
            </motion.div>
          ))
        ) : searchTerm ? (
          <div className="col-span-full py-20 text-center space-y-6">
            <div className="size-24 bg-slate-50 rounded-[3rem] flex items-center justify-center mx-auto">
              <Search className="size-10 text-slate-200" />
            </div>
            <div className="space-y-2">
              <p className="text-2xl font-black text-slate-900 font-display tracking-tight">No results found</p>
              <p className="text-slate-400 font-medium">We couldn't find any users matching "{searchTerm}"</p>
            </div>
          </div>
        ) : (
          <>
            <div className="col-span-full">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight font-display mb-8">Suggested for you</h3>
            </div>
            {suggestions.map((profile) => (
              <motion.div 
                key={profile.uid}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-slate-200/50 transition-all cursor-pointer flex items-center gap-6 group"
              >
                <Link to={`/profile/${profile.uid}`} className="flex items-center gap-6 w-full">
                  <div className="relative">
                    <div className="size-20 rounded-[2rem] p-1 bg-gradient-to-tr from-amber-400 to-rose-500 group-hover:rotate-6 transition-transform">
                      <div className="size-full rounded-[1.8rem] p-1 bg-white">
                        <img 
                          src={profile.photo} 
                          alt={profile.username} 
                          className="size-full rounded-[1.6rem] object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-black text-slate-900 truncate font-display tracking-tight">@{profile.username}</h3>
                    <p className="text-sm font-bold text-slate-400 truncate">{profile.name}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                    <ArrowRight className="size-6" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
