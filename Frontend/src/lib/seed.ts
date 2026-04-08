import { collection, addDoc, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';

const RANDOM_USERS = [
  { username: 'alex_vibe', name: 'Alex Rivera', bio: 'Living life one photo at a time 📸', photo: 'https://picsum.photos/seed/alex/400' },
  { username: 'sarah_j', name: 'Sarah Jenkins', bio: 'Coffee lover & tech enthusiast ☕️', photo: 'https://picsum.photos/seed/sarah/400' },
  { username: 'mike_travels', name: 'Mike Thompson', bio: 'Exploring the world 🌍', photo: 'https://picsum.photos/seed/mike/400' },
  { username: 'emma_art', name: 'Emma Wilson', bio: 'Digital artist & dreamer ✨', photo: 'https://picsum.photos/seed/emma/400' },
  { username: 'david_codes', name: 'David Chen', bio: 'Building the future with code 💻', photo: 'https://picsum.photos/seed/david/400' },
  { username: 'luna_sky', name: 'Luna Sky', bio: 'Stargazer and night owl 🌙', photo: 'https://picsum.photos/seed/luna/400' },
  { username: 'ocean_blue', name: 'Kai Ocean', bio: 'Surfer | Dreamer | Explorer 🌊', photo: 'https://picsum.photos/seed/ocean/400' },
  { username: 'urban_explorer', name: 'Leo Urban', bio: 'Finding beauty in concrete jungles 🏙️', photo: 'https://picsum.photos/seed/urban/400' },
  { username: 'chef_mario', name: 'Mario Rossi', bio: 'Cooking with passion 🍝', photo: 'https://picsum.photos/seed/chef/400' },
  { username: 'fitness_freak', name: 'Zoe Fit', bio: 'Stronger every day 💪', photo: 'https://picsum.photos/seed/fitness/400' },
];

const RANDOM_POSTS = [
  { caption: 'Golden hour magic ✨', imageUrl: 'https://picsum.photos/seed/post1/1080/1080' },
  { caption: 'Weekend vibes in the city 🏙️', imageUrl: 'https://picsum.photos/seed/post2/1080/1080' },
  { caption: 'Nature is the best therapy 🌿', imageUrl: 'https://picsum.photos/seed/post3/1080/1080' },
  { caption: 'New project coming soon! 🚀', imageUrl: 'https://picsum.photos/seed/post4/1080/1080' },
  { caption: 'Best brunch ever 🥞', imageUrl: 'https://picsum.photos/seed/post5/1080/1080' },
  { caption: 'Morning coffee and code ☕️💻', imageUrl: 'https://picsum.photos/seed/post6/1080/1080' },
  { caption: 'Sunset at the beach 🌅', imageUrl: 'https://picsum.photos/seed/post7/1080/1080' },
  { caption: 'Art is life 🎨', imageUrl: 'https://picsum.photos/seed/post8/1080/1080' },
  { caption: 'City lights 🌃', imageUrl: 'https://picsum.photos/seed/post9/1080/1080' },
  { caption: 'Healthy lifestyle 🥗', imageUrl: 'https://picsum.photos/seed/post10/1080/1080' },
];

export const seedRandomUsers = async () => {
  try {
    for (const user of RANDOM_USERS) {
      const uid = `seed_${user.username}`;
      await setDoc(doc(db, 'users', uid), {
        uid,
        ...user,
        username_lowercase: user.username.toLowerCase(),
        name_lowercase: user.name.toLowerCase(),
        followersCount: Math.floor(Math.random() * 5000),
        followingCount: Math.floor(Math.random() * 1000),
        isPrivate: false,
        createdAt: serverTimestamp()
      });
    }
    alert(`Seeded ${RANDOM_USERS.length} users!`);
  } catch (error) {
    console.error('Seed error:', error);
  }
};

export const seedRandomPosts = async () => {
  try {
    for (const post of RANDOM_POSTS) {
      const randomUser = RANDOM_USERS[Math.floor(Math.random() * RANDOM_USERS.length)];
      await addDoc(collection(db, 'posts'), {
        userId: `seed_${randomUser.username}`,
        username: randomUser.username,
        userPhoto: randomUser.photo,
        ...post,
        likes: [],
        createdAt: serverTimestamp()
      });
    }
    alert(`Seeded ${RANDOM_POSTS.length} posts!`);
  } catch (error) {
    console.error('Seed error:', error);
  }
};
