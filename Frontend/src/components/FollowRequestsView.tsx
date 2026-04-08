import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  addDoc, 
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from './FirebaseProvider';
import { motion, AnimatePresence } from 'motion/react';
import { Check, X, User, Clock } from 'lucide-react';
import { cn } from '../lib/utils';

interface FollowRequest {
  id: string;
  fromId: string;
  toId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: any;
  fromData?: {
    name: string;
    username: string;
    photo: string;
  };
}

export const FollowRequestsView = () => {
  const { user } = useFirebase();
  const [requests, setRequests] = useState<FollowRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'follow_requests'),
      where('toId', '==', user.uid),
      where('status', '==', 'pending')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const reqs = await Promise.all(snapshot.docs.map(async (d) => {
        const data = d.data() as FollowRequest;
        const userDoc = await getDoc(doc(db, 'users', data.fromId));
        return {
          id: d.id,
          ...data,
          fromData: userDoc.exists() ? userDoc.data() as any : undefined
        };
      }));
      setRequests(reqs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'follow_requests');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAccept = async (request: FollowRequest) => {
    try {
      // 1. Create follow doc
      await addDoc(collection(db, 'follows'), {
        followerId: request.fromId,
        followingId: user!.uid,
        createdAt: serverTimestamp()
      });

      // 2. Update counts
      await updateDoc(doc(db, 'users', user!.uid), {
        followersCount: increment(1)
      });
      await updateDoc(doc(db, 'users', request.fromId), {
        followingCount: increment(1)
      });

      // 3. Delete request
      await deleteDoc(doc(db, 'follow_requests', request.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'follow_requests');
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'follow_requests', requestId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'follow_requests');
    }
  };

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-20 bg-white rounded-3xl" /><div className="h-20 bg-white rounded-3xl" /></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter font-display">Follow Requests</h2>
        <div className="px-4 py-1 bg-indigo-100 text-indigo-600 rounded-full text-xs font-black uppercase tracking-widest">
          {requests.length} Pending
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="bg-white rounded-[3rem] p-16 text-center border border-slate-100 shadow-sm space-y-6">
          <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto">
            <Clock className="size-10 text-slate-300" />
          </div>
          <div className="space-y-2">
            <p className="text-xl font-black text-slate-900 font-display">No pending requests</p>
            <p className="text-slate-400 font-medium">When people ask to follow you, they'll show up here.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {requests.map((request) => (
              <motion.div
                key={request.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:shadow-xl transition-all"
              >
                <div className="size-16 rounded-2xl overflow-hidden bg-slate-100 border-2 border-white shadow-sm">
                  <img 
                    src={request.fromData?.photo || 'https://picsum.photos/seed/user/200'} 
                    alt="" 
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-black text-slate-900 truncate tracking-tight">{request.fromData?.name}</p>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest truncate">@{request.fromData?.username}</p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleAccept(request)}
                    className="size-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-90"
                  >
                    <Check className="size-6" />
                  </button>
                  <button
                    onClick={() => handleReject(request.id)}
                    className="size-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-90"
                  >
                    <X className="size-6" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
