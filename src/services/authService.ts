import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { compressImageForFirestore } from '../lib/image';

export async function registerUser(email: string, password: string, name: string) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name });
  await setDoc(doc(db, 'users', credential.user.uid), {
    uid: credential.user.uid,
    name,
    email,
    profileImage: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return credential.user;
}

export async function loginUser(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function logoutUser() {
  return signOut(auth);
}

export async function updateUserProfile(uid: string, name: string, email: string, image?: File) {
  let profileImage = auth.currentUser?.photoURL || '';
  let imageUploadFailed = false;

  if (image) {
    try {
      profileImage = await compressImageForFirestore(image);
    } catch (error) {
      imageUploadFailed = true;
      console.warn('Profile image upload failed', error);
    }
  }

  await setDoc(
    doc(db, 'users', uid),
    {
      uid,
      name,
      email,
      profileImage,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp()
    },
    { merge: true }
  );

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: name, photoURL: profileImage });
  }

  return { imageUploadFailed };
}
