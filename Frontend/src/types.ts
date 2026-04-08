import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  username: string;
  username_lowercase?: string;
  name: string;
  name_lowercase?: string;
  bio: string;
  photo: string;
  followersCount: number;
  followingCount: number;
  isPrivate?: boolean;
  createdAt: any;
}

export interface Post {
  id: string;
  userId: string;
  username: string;
  userPhoto: string;
  imageUrl: string;
  caption: string;
  likes: string[];
  createdAt: any;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userPhoto: string;
  text: string;
  createdAt: any;
}

export interface Story {
  id: string;
  userId: string;
  username: string;
  userPhoto: string;
  imageUrl: string;
  createdAt: any;
}

export interface Chat {
  id: string;
  participants: string[];
  participantsData: Record<string, {
    name: string;
    username: string;
    photo: string;
  }>;
  lastMessage: string;
  lastMessageTime: any;
  createdAt: any;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: any;
}
