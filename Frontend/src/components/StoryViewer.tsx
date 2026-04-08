import React, { useState, useEffect } from 'react';
import { X, Send, MessageCircle } from 'lucide-react';
import { Story } from '../types';
import { useFirebase } from './FirebaseProvider';
import { addDoc, collection, serverTimestamp, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { formatDistanceToNow } from 'date-fns';
import { ensureDate } from '../lib/utils';

interface StoryViewerProps {
  stories: Story[];
  initialIndex: number;
  onClose: () => void;
}

export const StoryViewer = ({ stories, initialIndex, onClose }: StoryViewerProps) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<any[]>([]);
  const { user, userProfile } = useFirebase();
  const story = stories[currentIndex];

  useEffect(() => {
    if (!story) return;

    const q = query(
      collection(db, 'story_comments'),
      where('storyId', '==', story.id),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'story_comments');
    });

    return () => unsubscribe();
  }, [story]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !user || !userProfile) return;

    try {
      await addDoc(collection(db, 'story_comments'), {
        storyId: story.id,
        userId: user.uid,
        username: userProfile.username,
        userPhoto: userProfile.photo,
        text: comment,
        createdAt: serverTimestamp()
      });
      setComment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'story_comments');
    }
  };

  const handleReply = async () => {
    if (!comment.trim() || !user || !userProfile) return;
    try {
      const chatsRef = collection(db, 'chats');
      const newChatRef = await addDoc(chatsRef, {
        participants: [user.uid, story.userId],
        participantsData: {
          [user.uid]: { name: userProfile.name, username: userProfile.username, photo: userProfile.photo },
          [story.userId]: { name: story.username, username: story.username, photo: story.userPhoto }
        },
        lastMessage: `Replied to story: ${comment}`,
        lastMessageTime: serverTimestamp(),
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'chats', newChatRef.id, 'messages'), {
        chatId: newChatRef.id,
        senderId: user.uid,
        text: `Replied to story: ${comment}`,
        createdAt: serverTimestamp()
      });

      setComment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
    }
  };

  if (!story) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm">
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors z-50"
      >
        <X className="size-8" />
      </button>

      <div className="relative w-full max-w-lg aspect-[9/16] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Progress Bars */}
        <div className="absolute top-4 left-4 right-4 flex gap-1 z-20">
          {stories.map((_, idx) => (
            <div 
              key={idx} 
              className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden"
            >
              <div 
                className={`h-full bg-white transition-all duration-300 ${idx === currentIndex ? 'w-full' : idx < currentIndex ? 'w-full' : 'w-0'}`}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-4 right-4 flex items-center gap-3 z-20">
          <div 
            className="size-10 rounded-full border-2 border-white bg-cover bg-center"
            style={{ backgroundImage: `url('${story.userPhoto}')` }}
          />
          <div className="flex-1">
            <p className="text-white font-bold text-sm">{story.username}</p>
            <p className="text-white/60 text-[10px] uppercase tracking-wider">
              {story.createdAt ? formatDistanceToNow(ensureDate(story.createdAt), { addSuffix: true }) : 'just now'}
            </p>
          </div>
        </div>

        {/* Image */}
        <div className="flex-1 relative">
          <img 
            src={story.imageUrl} 
            alt="Story" 
            className="w-full h-full object-cover"
          />
          
          {/* Navigation Areas */}
          <div className="absolute inset-0 flex">
            <div className="flex-1 cursor-pointer" onClick={handlePrev} />
            <div className="flex-1 cursor-pointer" onClick={handleNext} />
          </div>
        </div>

        {/* Comments Section */}
        <div className="p-4 bg-gradient-to-t from-black/80 to-transparent">
          <div className="max-h-32 overflow-y-auto custom-scrollbar mb-4 space-y-2">
            {comments.map(c => (
              <div key={c.id} className="flex gap-2 text-xs">
                <span className="font-bold text-white">{c.username}</span>
                <span className="text-white/80">{c.text}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendComment} className="flex gap-2">
            <input 
              type="text" 
              placeholder="Send a message..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="flex-1 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button 
              type="submit"
              className="p-2 bg-primary text-white rounded-full hover:bg-primary/90 transition-colors"
            >
              <Send className="size-4" />
            </button>
            <button 
              type="button"
              onClick={handleReply}
              className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors"
            >
              <MessageCircle className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
