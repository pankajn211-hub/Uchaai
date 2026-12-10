import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  clampStr,
  db,
  handleFirestoreError,
  sanitizeStringArray,
} from '../lib/firebase';
import { HostProfile, UserPrivate, UserPublic, UserRole } from '../types';

const PENDING_ROLE_KEY = 'uchaai_pending_role';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: UserPublic | null;
  privateProfile: UserPrivate | null;
  hostProfile: HostProfile | null;
  isAdmin: boolean;
  isEmailVerified: boolean;
  profileLoading: boolean;
  signInWithGoogle: (preferredRole?: UserRole) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole,
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUserState: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfiles: (
    publicData: Partial<Pick<UserPublic, 'displayName' | 'role' | 'bio' | 'preferredRegion' | 'photoUrl'>>,
    privateData?: Partial<Pick<UserPrivate, 'phone' | 'emergencyContact' | 'address'>>,
  ) => Promise<void>;
  submitHostApplication: (
    input: Omit<HostProfile, 'uid' | 'verificationStatus' | 'isDemo' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserPublic | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivate | null>(null);
  const [hostProfile, setHostProfile] = useState<HostProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadUserRecords = useCallback(async (firebaseUser: User) => {
    if (!firebaseUser.emailVerified) {
      setUserProfile(null);
      setPrivateProfile(null);
      setHostProfile(null);
      setIsAdmin(false);
      return;
    }

    setProfileLoading(true);
    try {
      const uid = firebaseUser.uid;
      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        const storedRole = localStorage.getItem(PENDING_ROLE_KEY);
        const initialRole: UserRole = storedRole === 'host' ? 'host' : 'traveller';
        localStorage.removeItem(PENDING_ROLE_KEY);

        const newPublic: UserPublic = {
          uid,
          displayName: clampStr(firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Traveller', 100),
          role: initialRole,
          photoUrl: clampStr(firebaseUser.photoURL || '', 500),
          bio: '',
          preferredRegion: '',
          accountStatus: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(userRef, newPublic);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }

        const privateRef = doc(db, 'users', uid, 'private', 'info');
        const newPrivate: UserPrivate = {
          uid,
          email: clampStr(firebaseUser.email || 'unknown@uchaai.local', 180),
          phone: '',
          emergencyContact: '',
          address: '',
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(privateRef, newPrivate);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/private/info`);
        }

        setUserProfile(newPublic);
        setPrivateProfile(newPrivate);
      } else {
        setUserProfile(userSnap.data() as UserPublic);
        const privateRef = doc(db, 'users', uid, 'private', 'info');
        try {
          const privSnap = await getDoc(privateRef);
          if (privSnap.exists()) {
            setPrivateProfile(privSnap.data() as UserPrivate);
          } else {
            const fallbackPriv: UserPrivate = {
              uid,
              email: clampStr(firebaseUser.email || 'unknown@uchaai.local', 180),
              phone: '',
              emergencyContact: '',
              address: '',
              updatedAt: serverTimestamp(),
            };
            await setDoc(privateRef, fallbackPriv);
            setPrivateProfile(fallbackPriv);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
        }
      }

      // Check host profile
      try {
        const hostSnap = await getDoc(doc(db, 'hosts', uid));
        setHostProfile(hostSnap.exists() ? (hostSnap.data() as HostProfile) : null);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `hosts/${uid}`);
      }

      // Check admin status
      let adminMatch =
        firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
        firebaseUser.emailVerified;
      if (!adminMatch) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', uid));
          adminMatch = adminSnap.exists();
        } catch {
          adminMatch = false;
        }
      }
      setIsAdmin(adminMatch);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        await loadUserRecords(firebaseUser);
      } else {
        setUserProfile(null);
        setPrivateProfile(null);
        setHostProfile(null);
        setIsAdmin(false);
      }
    });
    return unsub;
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(
    async (preferredRole?: UserRole) => {
      if (preferredRole) {
        localStorage.setItem(PENDING_ROLE_KEY, preferredRole);
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      await loadUserRecords(cred.user);
    },
    [loadUserRecords],
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName: string, role: UserRole) => {
      localStorage.setItem(PENDING_ROLE_KEY, role);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: clampStr(displayName, 100) });
      await sendEmailVerification(cred.user);
      setUser({ ...cred.user });
    },
    [],
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await loadUserRecords(cred.user);
    },
    [loadUserRecords],
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserState = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed);
      await loadUserRecords(refreshed);
    }
  }, [loadUserRecords]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserProfile(null);
    setPrivateProfile(null);
    setHostProfile(null);
    setIsAdmin(false);
  }, []);

  const updateProfiles = useCallback(
    async (
      publicData: Partial<Pick<UserPublic, 'displayName' | 'role' | 'bio' | 'preferredRegion' | 'photoUrl'>>,
      privateData?: Partial<Pick<UserPrivate, 'phone' | 'emergencyContact' | 'address'>>,
    ) => {
      if (!auth.currentUser) throw new Error('Authentication required');
      const uid = auth.currentUser.uid;
      const pubPayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (publicData.displayName !== undefined) pubPayload.displayName = clampStr(publicData.displayName, 100);
      if (publicData.role !== undefined && (publicData.role === 'traveller' || publicData.role === 'host')) {
        pubPayload.role = publicData.role;
      }
      if (publicData.bio !== undefined) pubPayload.bio = clampStr(publicData.bio, 600);
      if (publicData.preferredRegion !== undefined) pubPayload.preferredRegion = clampStr(publicData.preferredRegion, 80);
      if (publicData.photoUrl !== undefined) pubPayload.photoUrl = clampStr(publicData.photoUrl, 500);

      try {
        await updateDoc(doc(db, 'users', uid), pubPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }

      if (privateData) {
        const privPayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (privateData.phone !== undefined) privPayload.phone = clampStr(privateData.phone, 30);
        if (privateData.emergencyContact !== undefined) {
          privPayload.emergencyContact = clampStr(privateData.emergencyContact, 160);
        }
        if (privateData.address !== undefined) privPayload.address = clampStr(privateData.address, 300);

        try {
          await updateDoc(doc(db, 'users', uid, 'private', 'info'), privPayload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
        }
      }

      await loadUserRecords(auth.currentUser);
    },
    [loadUserRecords],
  );

  const submitHostApplication = useCallback(
    async (
      input: Omit<HostProfile, 'uid' | 'verificationStatus' | 'isDemo' | 'createdAt' | 'updatedAt'>,
    ) => {
      if (!auth.currentUser) throw new Error('Authentication required');
      const uid = auth.currentUser.uid;
      const hostRef = doc(db, 'hosts', uid);
      const existingSnap = await getDoc(hostRef);

      if (!existingSnap.exists()) {
        const payload: HostProfile = {
          uid,
          familyName: clampStr(input.familyName, 100),
          primaryHostName: clampStr(input.primaryHostName, 100),
          village: clampStr(input.village, 80),
          district: clampStr(input.district, 80),
          state: input.state,
          languagesSpoken: sanitizeStringArray(input.languagesSpoken || [], 10, 40),
          familyStory: clampStr(input.familyStory, 1200),
          emergencyPhone: clampStr(input.emergencyPhone || '', 30),
          idVerificationRef: clampStr(input.idVerificationRef || '', 160),
          verificationStatus: 'pending',
          isDemo: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(hostRef, payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `hosts/${uid}`);
        }
      } else {
        try {
          await updateDoc(hostRef, {
            familyName: clampStr(input.familyName, 100),
            primaryHostName: clampStr(input.primaryHostName, 100),
            village: clampStr(input.village, 80),
            district: clampStr(input.district, 80),
            state: input.state,
            languagesSpoken: sanitizeStringArray(input.languagesSpoken || [], 10, 40),
            familyStory: clampStr(input.familyStory, 1200),
            emergencyPhone: clampStr(input.emergencyPhone || '', 30),
            idVerificationRef: clampStr(input.idVerificationRef || '', 160),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `hosts/${uid}`);
        }
      }

      // Upgrade user role to 'host' cleanly
      try {
        await updateDoc(doc(db, 'users', uid), {
          role: 'host',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }

      await loadUserRecords(auth.currentUser);
    },
    [loadUserRecords],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        userProfile,
        privateProfile,
        hostProfile,
        isAdmin,
        isEmailVerified: Boolean(user?.emailVerified),
        profileLoading,
        signInWithGoogle,
        registerWithEmail,
        loginWithEmail,
        resetPassword,
        resendVerification,
        refreshUserState,
        logout,
        updateProfiles,
        submitHostApplication,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
