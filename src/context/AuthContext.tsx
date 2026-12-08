import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { ArtistProfile, UserPrivateData } from '../types';
import { generateCrewId, validateProfileInput } from '../utils/validation';

interface AuthContextValue {
  user: User | null;
  profile: ArtistProfile | null;
  privateData: UserPrivateData | null;
  isAdmin: boolean;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  updateArtistProfile: (input: {
    displayName: string;
    bio: string;
    specialty: string;
    avatarUrl: string;
    avatarPublicId?: string;
    letterboxdUsername?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivateData | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubPrivate: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubPrivate) {
        unsubPrivate();
        unsubPrivate = null;
      }

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setPrivateData(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      // Check admin status
      let adminStatus =
        currentUser.emailVerified && currentUser.email === BOOTSTRAP_ADMIN_EMAIL;
      if (!adminStatus && currentUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
          if (adminDoc.exists()) {
            adminStatus = true;
          }
        } catch {
          // Non-admin read denial expected for regular users
        }
      }
      setIsAdmin(adminStatus);

      // Ensure verified users have a profile + unique Crew ID
      if (currentUser.emailVerified) {
        try {
          const profileRef = doc(db, 'profiles', currentUser.uid);
          const privateRef = doc(db, 'usersPrivate', currentUser.uid);
          const existingProfile = await getDoc(profileRef);

          if (!existingProfile.exists()) {
            const crewId = generateCrewId();
            const rawName =
              currentUser.displayName?.trim() ||
              currentUser.email?.split('@')[0] ||
              'Artista Creat Crew';
            const displayName = rawName.slice(0, 60).length >= 2 ? rawName.slice(0, 60) : 'Artista';
            const avatarUrl = (currentUser.photoURL || '').slice(0, 500);

            const batch = writeBatch(db);
            batch.set(profileRef, {
              uid: currentUser.uid,
              crewId,
              displayName,
              bio: 'Membro do coletivo de desenho Creat Crew.',
              specialty: 'Ilustração & Sketchbook',
              avatarUrl,
              avatarPublicId: '',
              letterboxdUsername: '',
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            batch.set(privateRef, {
              uid: currentUser.uid,
              email: (currentUser.email || '').slice(0, 120),
              crewId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await batch.commit();
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `profiles/${currentUser.uid}`);
        }
      }

      unsubProfile = onSnapshot(
        doc(db, 'profiles', currentUser.uid),
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as ArtistProfile);
          } else {
            setProfile(null);
          }
          setAuthReady(true);
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, `profiles/${currentUser.uid}`);
        },
      );

      unsubPrivate = onSnapshot(
        doc(db, 'usersPrivate', currentUser.uid),
        (snap) => {
          if (snap.exists()) {
            setPrivateData(snap.data() as UserPrivateData);
          } else {
            setPrivateData(null);
          }
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, `usersPrivate/${currentUser.uid}`);
        },
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubPrivate) unsubPrivate();
    };
  }, []);

  const clearAuthError = () => setAuthError(null);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== 'auth/popup-closed-by-user') {
        setAuthError('Não foi possível concluir o login com Google.');
      }
      throw err;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'O login por senha ainda não foi ativado no Console do Firebase (Authentication > Sign-in method > E-mail/senha). Use "Entrar com E-mail Google" ou ative o provedor no console.',
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setAuthError('E-mail ou senha incorretos.');
      } else {
        setAuthError('Erro ao entrar com e-mail e senha.');
      }
      throw err;
    }
  };

  const registerWithEmail = async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateFirebaseAuthProfile(cred.user, { displayName: displayName.trim().slice(0, 60) });
      }
      await sendEmailVerification(cred.user);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'O cadastro por senha precisa ser ativado no Console do Firebase (Authentication > Sign-in method > E-mail/senha). Você já pode entrar imediatamente usando "Entrar com E-mail Google".',
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('Este e-mail já está cadastrado.');
      } else if (code === 'auth/weak-password') {
        setAuthError('A senha precisa ter pelo menos 6 caracteres.');
      } else {
        setAuthError('Erro ao criar conta com e-mail.');
      }
      throw err;
    }
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateArtistProfile = async (input: {
    displayName: string;
    bio: string;
    specialty: string;
    avatarUrl: string;
    avatarPublicId?: string;
    letterboxdUsername?: string;
  }) => {
    if (!user) throw new Error('Usuário não autenticado.');
    const clean = validateProfileInput({
      ...input,
      avatarPublicId:
        input.avatarPublicId !== undefined
          ? input.avatarPublicId
          : profile?.avatarPublicId || '',
      letterboxdUsername:
        input.letterboxdUsername !== undefined
          ? input.letterboxdUsername
          : profile?.letterboxdUsername || '',
    });
    const profilePath = `profiles/${user.uid}`;
    try {
      await updateDoc(doc(db, 'profiles', user.uid), {
        displayName: clean.displayName,
        bio: clean.bio,
        specialty: clean.specialty,
        avatarUrl: clean.avatarUrl,
        avatarPublicId: clean.avatarPublicId,
        letterboxdUsername: clean.letterboxdUsername,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, profilePath);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateData,
        isAdmin,
        authReady,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        logout,
        updateArtistProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return ctx;
}
