import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface UserProfile {
  name: string;
  avatar: string;
  isOnboarded: boolean;
  role: 'user' | 'admin';
  telegramChatId?: string;
  telegramConnected?: boolean;
}

interface UserContextType {
  user: UserProfile | null;
  setUser: (user: UserProfile) => void;
  updateUser: (updates: Partial<UserProfile>) => void;
  isOnboarded: boolean;
  setOnboarded: (value: boolean) => void;
}

const defaultUser: UserProfile = {
  name: '',
  avatar: '',
  isOnboarded: false,
  role: 'admin', // Default to admin for demo
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('krony-user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isOnboarded, setOnboardedState] = useState(() => {
    return localStorage.getItem('krony-onboarded') === 'true';
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('krony-user', JSON.stringify(user));
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('krony-onboarded', String(isOnboarded));
  }, [isOnboarded]);

  const setUser = (newUser: UserProfile) => {
    setUserState(newUser);
  };

  const updateUser = (updates: Partial<UserProfile>) => {
    setUserState(prev => prev ? { ...prev, ...updates } : { ...defaultUser, ...updates });
  };

  const setOnboarded = (value: boolean) => {
    setOnboardedState(value);
    if (user) {
      setUserState({ ...user, isOnboarded: value });
    }
  };

  return (
    <UserContext.Provider value={{ user, setUser, updateUser, isOnboarded, setOnboarded }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
