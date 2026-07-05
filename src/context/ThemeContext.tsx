import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { themeColors } from '../theme/colors';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

type ThemeType = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeType;
  colors: typeof themeColors.light;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  colors: themeColors.light,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { appUser, firebaseUser } = useAuth();
  const [theme, setTheme] = useState<ThemeType>('light');

  // Puxa o tema lá do banco de dados quando o usuário loga
  useEffect(() => {
    if (appUser?.preferences?.theme) {
      setTheme(appUser.preferences.theme as ThemeType);
    }
  }, [appUser]);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);

    // Salva a preferência lá no Firebase pra continuar escuro/claro no próximo login
    if (firebaseUser) {
      const userRef = doc(db, 'users', firebaseUser.uid);
      await updateDoc(userRef, {
        'preferences.theme': newTheme
      });
    }
  };

  const colors = themeColors[theme];

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);