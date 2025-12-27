import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';

interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  currentPhase: 'focus' | 'break';
  timeRemaining: number;
  currentRound: number;
  totalRounds: number;
  focusDuration: number;
  breakDuration: number;
  isDeepFocus: boolean;
  deepFocusTime: number;
}

interface TimerContextType {
  timerState: TimerState;
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  skipPhase: () => void;
  resetTimer: () => void;
  updateSettings: (settings: Partial<Pick<TimerState, 'focusDuration' | 'breakDuration' | 'totalRounds'>>) => void;
  toggleDeepFocus: () => void;
}

const defaultState: TimerState = {
  isRunning: false,
  isPaused: false,
  currentPhase: 'focus',
  timeRemaining: 25 * 60,
  currentRound: 1,
  totalRounds: 4,
  focusDuration: 25,
  breakDuration: 5,
  isDeepFocus: false,
  deepFocusTime: 0,
};

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export const TimerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [timerState, setTimerState] = useState<TimerState>(() => {
    const saved = localStorage.getItem('krony-timer-state');
    if (saved) {
      try {
        return { ...defaultState, ...JSON.parse(saved) };
      } catch {
        return defaultState;
      }
    }
    return defaultState;
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    localStorage.setItem('krony-timer-state', JSON.stringify(timerState));
  }, [timerState]);

  useEffect(() => {
    if (timerState.isRunning && !timerState.isPaused) {
      intervalRef.current = setInterval(() => {
        setTimerState(prev => {
          if (prev.isDeepFocus) {
            return { ...prev, deepFocusTime: prev.deepFocusTime + 1 };
          }

          if (prev.timeRemaining <= 0) {
            // Phase complete
            if (prev.currentPhase === 'focus') {
              if (prev.currentRound >= prev.totalRounds) {
                // All rounds complete
                return {
                  ...prev,
                  isRunning: false,
                  currentPhase: 'focus',
                  currentRound: 1,
                  timeRemaining: prev.focusDuration * 60,
                };
              }
              // Switch to break
              return {
                ...prev,
                currentPhase: 'break',
                timeRemaining: prev.breakDuration * 60,
              };
            } else {
              // Switch to next focus round
              return {
                ...prev,
                currentPhase: 'focus',
                currentRound: prev.currentRound + 1,
                timeRemaining: prev.focusDuration * 60,
              };
            }
          }

          return { ...prev, timeRemaining: prev.timeRemaining - 1 };
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [timerState.isRunning, timerState.isPaused, timerState.isDeepFocus]);

  const startTimer = () => {
    setTimerState(prev => ({
      ...prev,
      isRunning: true,
      isPaused: false,
      timeRemaining: prev.isDeepFocus ? 0 : prev.focusDuration * 60,
      deepFocusTime: prev.isDeepFocus ? 0 : prev.deepFocusTime,
    }));
  };

  const pauseTimer = () => {
    setTimerState(prev => ({ ...prev, isPaused: true }));
  };

  const resumeTimer = () => {
    setTimerState(prev => ({ ...prev, isPaused: false }));
  };

  const skipPhase = () => {
    setTimerState(prev => {
      if (prev.currentPhase === 'focus') {
        return {
          ...prev,
          currentPhase: 'break',
          timeRemaining: prev.breakDuration * 60,
        };
      }
      return {
        ...prev,
        currentPhase: 'focus',
        currentRound: Math.min(prev.currentRound + 1, prev.totalRounds),
        timeRemaining: prev.focusDuration * 60,
      };
    });
  };

  const resetTimer = () => {
    setTimerState(prev => ({
      ...prev,
      isRunning: false,
      isPaused: false,
      currentPhase: 'focus',
      currentRound: 1,
      timeRemaining: prev.focusDuration * 60,
      deepFocusTime: 0,
    }));
  };

  const updateSettings = (settings: Partial<Pick<TimerState, 'focusDuration' | 'breakDuration' | 'totalRounds'>>) => {
    setTimerState(prev => {
      const newState = { ...prev, ...settings };
      if (settings.focusDuration && !prev.isRunning) {
        newState.timeRemaining = settings.focusDuration * 60;
      }
      return newState;
    });
  };

  const toggleDeepFocus = () => {
    setTimerState(prev => ({
      ...prev,
      isDeepFocus: !prev.isDeepFocus,
      isRunning: false,
      isPaused: false,
      timeRemaining: !prev.isDeepFocus ? 0 : prev.focusDuration * 60,
      deepFocusTime: 0,
    }));
  };

  return (
    <TimerContext.Provider value={{
      timerState,
      startTimer,
      pauseTimer,
      resumeTimer,
      skipPhase,
      resetTimer,
      updateSettings,
      toggleDeepFocus,
    }}>
      {children}
    </TimerContext.Provider>
  );
};

export const useTimer = () => {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
};
