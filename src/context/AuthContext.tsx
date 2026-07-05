import React, { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { AppUser } from "../types/User";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  appUser: null,
  loading: true,
});

const SECURE_STORE_UID_KEY = "estante_livros_last_uid";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Escuta mudanças no estado de autenticação (logado/deslogado)
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (user) {
        await SecureStore.setItemAsync(SECURE_STORE_UID_KEY, user.uid);
        
        // Escuta em tempo real mudanças no documento do usuário no Firestore
        const userRef = doc(db, "users", user.uid);
        
        // Primeiro, garante que o documento existe (cria caso seja o primeiro login)
        const snapshot = await getDoc(userRef);
        if (!snapshot.exists()) {
          const newUser: AppUser = {
            uid: user.uid,
            name: user.displayName ?? "",
            email: user.email ?? "",
            profilePictureUrl: user.photoURL ?? "",
            bio: "",
            preferences: {
              theme: "light",
              primaryColor: "#2F80ED",
              language: "pt-BR",
            },
          };
          await setDoc(userRef, newUser);
        }

        // Retorna o unsubscribe do listener em tempo real
        return onSnapshot(
          userRef, 
          (docSnap) => {
            if (docSnap.exists()) {
              setAppUser(docSnap.data() as AppUser);
            }
            setLoading(false);
          },
          (error) => {
            // Esse console.warn ou log ignora o erro de permissão que ocorre no logout
            if (error.code === 'permission-denied') {
              console.log("Listener do Firestore encerrado (esperado no logout).");
            } else {
              console.error("Erro no listener do Firestore:", error);
            }
          }
        );
      } else {
        await SecureStore.deleteItemAsync(SECURE_STORE_UID_KEY);
        setAppUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ firebaseUser, appUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}