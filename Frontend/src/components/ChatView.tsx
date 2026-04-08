import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  doc,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from './FirebaseProvider';
import { Chat, Message } from '../types';
import { 
  Send, 
  MessageCircle, 
  ChevronLeft,
  Image as ImageIcon
} from 'lucide-react';
import { format } from 'date-fns';
import { ensureDate, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export const ChatView = () => {
  const { user } = useFirebase();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setChats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!selectedChat) return;

    const q = query(
      collection(db, 'chats', selectedChat.id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'messages');
    });

    return () => unsubscribe();
  }, [selectedChat]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // const handleSendMessage = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (!newMessage.trim() || !user || !selectedChat) return;

  //   try {
  //     const messageData = {
  //       chatId: selectedChat.id,
  //       senderId: user.uid,
  //       text: newMessage,
  //       createdAt: serverTimestamp()
  //     };

  //     await addDoc(collection(db, 'chats', selectedChat.id, 'messages'), messageData);
      
  //     await updateDoc(doc(db, 'chats', selectedChat.id), {
  //       lastMessage: newMessage,
  //       lastMessageTime: serverTimestamp()
  //     });

  //     setNewMessage('');
  //   } catch (error) {
  //     handleFirestoreError(error, OperationType.CREATE, 'messages');
  //   }
  // };

const handleSendMessage = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!newMessage.trim() || !user || !selectedChat) return;

  try {

    const res = await fetch("http://127.0.0.1:8000/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: newMessage
      })
    });

    if (!res.ok) {
      throw new Error("Moderation API failed");
    }

    const result = await res.json();

    let finalMessage = newMessage;

    if (result?.action === "REVIEW") {
      alert("Please review your message before sending.");
      return;
    }

    if (result?.action === "BLOCK") {
      finalMessage = "message potentially abusive";
    }

    const messageData = {
      chatId: selectedChat.id,
      senderId: user.uid,
      text: finalMessage,
      createdAt: serverTimestamp()
    };

    await addDoc(
      collection(db, "chats", selectedChat.id, "messages"),
      messageData
    );

    await updateDoc(doc(db, "chats", selectedChat.id), {
      lastMessage: finalMessage,
      lastMessageTime: serverTimestamp()
    });

    setNewMessage("");

  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, "messages");
  }
};



  if (!user) return null;

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-white rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
      {/* Sidebar */}
      <div className={cn(
        "w-full md:w-96 border-r border-slate-100 flex flex-col bg-slate-50/30",
        selectedChat && "hidden md:flex"
      )}>
        <div className="p-8 border-b border-slate-100">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter font-display">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {chats.map(chat => {
            const otherUserId = chat.participants.find(p => p !== user?.uid);
            const otherUser = otherUserId ? chat.participantsData[otherUserId] : null;
            if (!otherUser) return null;

            return (
              <button
                key={chat.id}
                onClick={() => setSelectedChat(chat)}
                className={cn(
                  "w-full p-5 rounded-3xl flex items-center gap-4 transition-all group",
                  selectedChat?.id === chat.id 
                    ? "bg-white shadow-xl shadow-slate-200/50 border border-slate-100" 
                    : "hover:bg-white/50"
                )}
              >
                <div className="relative">
                  <img 
                    src={otherUser.photo || `https://picsum.photos/seed/${otherUserId}/200`} 
                    alt={otherUser.username} 
                    className="size-14 rounded-2xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-1 -right-1 size-4 bg-emerald-500 border-2 border-white rounded-full" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="font-black text-slate-900 truncate font-display tracking-tight">@{otherUser.username}</p>
                  <p className="text-xs font-medium text-slate-400 truncate">{chat.lastMessage || "Start a conversation"}</p>
                </div>
              </button>
            );
          })}
          {chats.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="p-6 bg-slate-100 rounded-[2.5rem]">
                <MessageCircle className="size-10 text-slate-300" />
              </div>
              <p className="text-slate-400 font-bold font-display">No conversations yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col bg-white",
        !selectedChat && "hidden md:flex"
      )}>
        {selectedChat ? (
          <>
            {/* Header */}
            <div className="p-6 md:p-8 border-b border-slate-100 flex items-center gap-4 bg-white/80 backdrop-blur-md sticky top-0 z-10">
              <button 
                onClick={() => setSelectedChat(null)}
                className="md:hidden p-3 hover:bg-slate-100 rounded-2xl transition-colors"
              >
                <ChevronLeft className="size-6" />
              </button>
              {(() => {
                const otherUserId = selectedChat.participants.find(p => p !== user?.uid);
                const otherUser = otherUserId ? selectedChat.participantsData[otherUserId] : null;
                return (
                  <>
                    <img 
                      src={otherUser?.photo} 
                      alt="User" 
                      className="size-12 rounded-2xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h3 className="font-black text-slate-900 font-display tracking-tight">
                        @{otherUser?.username}
                      </h3>
                      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Online Now</p>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/30"
            >
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => {
                  const isMe = msg.senderId === user?.uid;
                  const showAvatar = idx === 0 || messages[idx-1].senderId !== msg.senderId;

                  return (
                    <motion.div 
                      key={msg.id} 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex items-end gap-3",
                        isMe ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      {!isMe && (
                        <div className="size-8 flex-shrink-0">
                          {showAvatar && (
                            <img 
                              src={selectedChat.participantsData[msg.senderId]?.photo} 
                              alt="Avatar" 
                              className="size-full rounded-xl object-cover"
                              referrerPolicy="no-referrer"
                            />
                          )}
                        </div>
                      )}
                      <div className={cn(
                        "max-w-[70%] p-5 rounded-[2rem] shadow-sm",
                        isMe 
                          ? "bg-indigo-600 text-white rounded-br-lg shadow-indigo-100" 
                          : "bg-white text-slate-900 rounded-bl-lg border border-slate-100"
                      )}>
                        <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                        <p className={cn(
                          "text-[9px] font-black uppercase tracking-widest mt-2 opacity-50",
                          isMe ? "text-indigo-100" : "text-slate-400"
                        )}>
                          {msg.createdAt ? format(ensureDate(msg.createdAt), 'HH:mm') : 'sending...'}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Input */}
            <div className="p-8 bg-white border-t border-slate-100">
              <form 
                onSubmit={handleSendMessage}
                className="flex items-center gap-4 bg-slate-50 p-2 rounded-[2rem] border border-slate-200 focus-within:ring-2 focus-within:ring-indigo-500 transition-all"
              >
                <button type="button" className="p-4 text-slate-400 hover:text-indigo-600 transition-colors">
                  <ImageIcon className="size-6" />
                </button>
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium py-4"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-100"
                >
                  <Send className="size-6" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-8 bg-slate-50/30">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
              <div className="relative p-12 bg-white rounded-[4rem] shadow-2xl border border-slate-100">
                <MessageCircle className="size-20 text-indigo-600" />
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter font-display">Your Inbox</h3>
              <p className="text-slate-500 font-medium max-w-xs mx-auto">Select a conversation from the sidebar to start chatting with your friends.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
