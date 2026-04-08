import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp, 
  updateDoc, 
  doc, 
  arrayUnion, 
  arrayRemove,
  deleteDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Post, Comment } from '../types';
import { useFirebase } from './FirebaseProvider';
import { 
  Heart, 
  MessageCircle, 
  Send, 
  MoreHorizontal, 
  Trash2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDistanceToNow } from 'date-fns';
import { ensureDate, cn } from '../lib/utils';
import { Link } from 'react-router-dom';

interface PostCardProps {
  post: Post;
  isModal?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({ post, isModal }) => {
  const { user, userProfile } = useFirebase();
  const [comments, setComments] = useState<Comment[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isLiking, setIsLiking] = useState(false);

  useEffect(() => {
    const commentsQuery = query(
      collection(db, 'posts', post.id, 'comments'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(commentsQuery, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `posts/${post.id}/comments`);
    });

    return () => unsubscribe();
  }, [post.id]);

  const handleLike = async () => {
    if (!user || isLiking) return;
    setIsLiking(true);
    const isLiked = post.likes.includes(user.uid);
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'posts');
    } finally {
      setIsLiking(false);
    }
  };

  // const handleAddComment = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (!user || !userProfile || !newComment.trim()) return;

  //   try {
  //     await addDoc(collection(db, 'posts', post.id, 'comments'), {
  //       postId: post.id,
  //       userId: user.uid,
  //       username: userProfile.username,
  //       userPhoto: userProfile.photo,
  //       text: newComment,
  //       createdAt: serverTimestamp()
  //     });
  //     setNewComment('');
  //   } catch (error) {
  //     handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}/comments`);
  //   }
  // };
const handleAddComment = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!user || !userProfile || !newComment.trim()) return;

  try {

    // Send comment to moderation API
    const res = await fetch("http://127.0.0.1:8000/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: newComment
      })
    });

    const result = await res.json();

    let finalComment = newComment;

    // Handle moderation result
    if (result.action === "REVIEW") {
      alert("Please review your comment before posting.");
      return;
    }

    if (result.action === "BLOCK") {
      finalComment = "comment potentially abusive";
    }

    // Save comment
    await addDoc(
      collection(db, "posts", post.id, "comments"),
      {
        postId: post.id,
        userId: user.uid,
        username: userProfile.username,
        userPhoto: userProfile.photo,
        text: finalComment,
        createdAt: serverTimestamp()
      }
    );

    setNewComment("");

  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}/comments`);
  }
};

const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'posts', post.id, 'comments', commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}/comments`);
    }
  };

  const isLiked = user ? post.likes.includes(user.uid) : false;

  return (
    <motion.article 
      initial={{ opacity: 0, scale: 0.98 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className={cn(
        "bg-white overflow-hidden group",
        isModal ? "h-full flex flex-col" : "rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100"
      )}
    >
      <div className="p-6 flex items-center justify-between">
        <Link to={`/profile/${post.userId}`} className="flex items-center gap-4 hover:opacity-70 transition-opacity">
          <div className="size-12 rounded-2xl p-0.5 bg-slate-100 group-hover:bg-indigo-100 transition-colors">
            <img 
              src={post.userPhoto} 
              alt={post.username} 
              className="size-full rounded-[0.9rem] object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <p className="text-sm font-black text-slate-900 tracking-tight">@{post.username}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              {post.createdAt ? formatDistanceToNow(ensureDate(post.createdAt), { addSuffix: true }) : 'just now'}
            </p>
          </div>
        </Link>
        {!isModal && (
          <button className="text-slate-300 hover:text-slate-600 transition-colors p-2 hover:bg-slate-50 rounded-xl">
            <MoreHorizontal className="size-6" />
          </button>
        )}
      </div>

      {!isModal && (
        <div className="aspect-[4/5] bg-slate-50 relative overflow-hidden">
          <img 
            src={post.imageUrl} 
            alt="Post content" 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <div className={cn("p-8 space-y-6", isModal && "flex-1 overflow-y-auto")}>
        <div className="flex items-center gap-8">
          <button 
            onClick={handleLike}
            className={cn(
              "flex items-center gap-3 transition-all active:scale-90 group/btn",
              isLiked ? "text-rose-500" : "text-slate-400 hover:text-rose-500"
            )}
          >
            <Heart className={cn("size-7 transition-all", isLiked ? "fill-current scale-110" : "group-hover/btn:scale-110")} />
            <span className="text-base font-black font-display">{post.likes.length}</span>
          </button>
          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-3 text-slate-400 hover:text-indigo-500 transition-all group/btn"
          >
            <MessageCircle className="size-7 group-hover/btn:scale-110 transition-transform" />
            <span className="text-base font-black font-display">{comments.length}</span>
          </button>
          <button className="text-slate-400 hover:text-indigo-500 transition-all ml-auto group/btn">
            <Send className="size-7 group-hover/btn:scale-110 transition-transform -rotate-12" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-base text-slate-700 leading-relaxed">
            <span className="font-black text-slate-900 mr-2 tracking-tight">@{post.username}</span>
            {post.caption}
          </p>
        </div>

        <AnimatePresence>
          {showComments && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-6 pt-4 border-t border-slate-50"
            >
              <div className="max-h-60 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                {comments.map(comment => (
                  <div key={comment.id} className="flex gap-3 group/comment">
                    <img 
                      src={comment.userPhoto} 
                      alt={comment.username} 
                      className="size-8 rounded-xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1">
                      <div className="bg-slate-50 p-3 rounded-2xl rounded-tl-none">
                        <p className="text-xs font-black text-slate-900 mb-1">@{comment.username}</p>
                        <p className="text-sm text-slate-600 leading-snug">{comment.text}</p>
                      </div>
                      <div className="flex items-center gap-4 mt-1 px-1">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                          {comment.createdAt ? formatDistanceToNow(ensureDate(comment.createdAt), { addSuffix: true }) : 'just now'}
                        </span>
                        {(user?.uid === comment.userId || user?.uid === post.userId) && (
                          <button 
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-[9px] text-rose-400 font-bold uppercase tracking-widest opacity-0 group-hover/comment:opacity-100 transition-opacity"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-center py-4 text-slate-400 text-sm italic">No comments yet. Be the first!</p>
                )}
              </div>

              <form onSubmit={handleAddComment} className="relative">
                <input 
                  type="text" 
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-6 pr-14 text-sm focus:ring-2 focus:ring-indigo-500 transition-all"
                />
                <button 
                  type="submit"
                  disabled={!newComment.trim()}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-indigo-600 disabled:opacity-30 transition-opacity"
                >
                  <Send className="size-5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
};
