import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Theme = 'light' | 'dark';
export type ThemeVariant = 'default' | 'forest' | 'ocean' | 'coffee' | 'classic';

interface ThemeContextType {
  theme: Theme;
  themeVariant: ThemeVariant;
  setTheme: (theme: Theme) => void;
  setThemeVariant: (variant: ThemeVariant) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('krony-theme');
    return (saved as Theme) || 'dark';
  });

  const [themeVariant, setThemeVariantState] = useState<ThemeVariant>(() => {
    const saved = localStorage.getItem('krony-theme-variant');
    return (saved as ThemeVariant) || 'default';
  });

  useEffect(() => {
    const root = document.documentElement;

    // Remove all theme classes
    root.classList.remove('light', 'dark', 'theme-forest', 'theme-ocean', 'theme-coffee', 'theme-classic');

    // Add current theme
    root.classList.add(theme);

    // Add variant if not default
    if (themeVariant !== 'default') {
      root.classList.add(`theme-${themeVariant}`);
    }

    localStorage.setItem('krony-theme', theme);
    localStorage.setItem('krony-theme-variant', themeVariant);
  }, [theme, themeVariant]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const setThemeVariant = (variant: ThemeVariant) => {
    setThemeVariantState(variant);
  };

  const toggleTheme = () => {
    setThemeState(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider value={{ theme, themeVariant, setTheme, setThemeVariant, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
