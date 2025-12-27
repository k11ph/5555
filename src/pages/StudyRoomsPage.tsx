import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { useTimer } from '@/contexts/TimerContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Settings,
  Users,
  Maximize2,
  Minimize2,
  Sparkles,
  PenTool,
  Target,
  Zap,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import SoundPlayer from '@/components/study/SoundPlayer';

const StudyRoomsPage: React.FC = () => {
  const {
    timerState,
    startTimer,
    pauseTimer,
    resumeTimer,
    skipPhase,
    resetTimer,
    updateSettings,
    toggleDeepFocus,
  } = useTimer();

  const [showSettings, setShowSettings] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [studentsCount, setStudentsCount] = useState(0);
  const [showMotivation, setShowMotivation] = useState(false);

  // Local settings state for unlimited customization
  const [localFocusDuration, setLocalFocusDuration] = useState(timerState.focusDuration.toString());
  const [localBreakDuration, setLocalBreakDuration] = useState(timerState.breakDuration.toString());
  const [localTotalRounds, setLocalTotalRounds] = useState(timerState.totalRounds.toString());

  useEffect(() => {
    const updateCount = () => setStudentsCount(Math.floor(Math.random() * 150) + 50);
    updateCount();
    const interval = setInterval(updateCount, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    if (timerState.isDeepFocus) return 100;
    const total = timerState.currentPhase === 'focus' 
      ? timerState.focusDuration * 60 
      : timerState.breakDuration * 60;
    return ((total - timerState.timeRemaining) / total) * 100;
  };

  const handleSettingsChange = (type: 'focus' | 'break' | 'rounds', value: string) => {
    const numValue = parseInt(value) || 0;
    
    if (type === 'focus') {
      setLocalFocusDuration(value);
      if (numValue > 0) updateSettings({ focusDuration: numValue });
    } else if (type === 'break') {
      setLocalBreakDuration(value);
      if (numValue > 0) updateSettings({ breakDuration: numValue });
    } else {
      setLocalTotalRounds(value);
      if (numValue > 0) updateSettings({ totalRounds: numValue });
    }
  };

  // Timer circle calculations
  const radius = 130;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (getProgress() / 100) * circumference;

  // Full screen focus mode - ONLY TIMER
  if (focusMode) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center z-50">
        <div className="fixed inset-0 bg-grid-pattern opacity-5" />
        
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setFocusMode(false)}
          className="absolute top-6 left-6 rounded-xl z-20"
        >
          <Minimize2 className="w-6 h-6" />
        </Button>

        <div className="text-center relative z-10">
          {/* Large Timer with circular progress - ONLY THIS */}
          <div className="relative w-96 h-96 mx-auto">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="192"
                cy="192"
                r="170"
                stroke="hsl(var(--muted))"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="192"
                cy="192"
                r="170"
                stroke="url(#focusGradient)"
                strokeWidth="10"
                fill="none"
                strokeDasharray={2 * Math.PI * 170}
                strokeDashoffset={2 * Math.PI * 170 - (getProgress() / 100) * 2 * Math.PI * 170}
                strokeLinecap="round"
                className="transition-all duration-1000"
                style={{ filter: 'drop-shadow(0 0 30px hsl(var(--primary)))' }}
              />
              <defs>
                <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--accent))" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-7xl font-bold gradient-text">
                {timerState.isDeepFocus 
                  ? formatTime(timerState.deepFocusTime)
                  : formatTime(timerState.timeRemaining)
                }
              </span>
              <span className="text-2xl text-muted-foreground mt-4">
                {timerState.isDeepFocus ? 'تركيز عميق' : timerState.currentPhase === 'focus' ? 'وقت التركيز' : 'وقت الراحة'}
              </span>
              {!timerState.isDeepFocus && (
                <span className="text-sm text-muted-foreground mt-2">
                  الجولة {timerState.currentRound} من {timerState.totalRounds}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold gradient-text mb-1">غرفة المذاكرة</h1>
            <p className="text-muted-foreground">ركز على مهامك وحقق أهدافك</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/whiteboard">
              <Button variant="outline" className="gap-2 rounded-xl">
                <PenTool className="w-5 h-5" />
                السبورة
              </Button>
            </Link>
            <Sheet open={showSettings} onOpenChange={setShowSettings}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-xl">
                  <Settings className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 glass-card border-0">
                <SheetHeader>
                  <SheetTitle className="text-right">إعدادات الجلسة</SheetTitle>
                </SheetHeader>
                <div className="space-y-6 mt-6">
                  {/* Focus Duration - Unlimited */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium flex items-center justify-between">
                      <span>مدة التركيز (دقيقة)</span>
                      <span className="text-primary font-bold">{timerState.focusDuration}</span>
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={localFocusDuration}
                      onChange={(e) => handleSettingsChange('focus', e.target.value)}
                      className="text-center text-lg font-semibold"
                      placeholder="أي وقت تريده..."
                    />
                    <p className="text-xs text-muted-foreground">يمكنك إدخال أي عدد من الدقائق</p>
                  </div>

                  {/* Break Duration - Unlimited */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium flex items-center justify-between">
                      <span>مدة الراحة (دقيقة)</span>
                      <span className="text-primary font-bold">{timerState.breakDuration}</span>
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={localBreakDuration}
                      onChange={(e) => handleSettingsChange('break', e.target.value)}
                      className="text-center text-lg font-semibold"
                      placeholder="أي وقت تريده..."
                    />
                  </div>

                  {/* Total Rounds - Unlimited */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium flex items-center justify-between">
                      <span>عدد الجولات</span>
                      <span className="text-primary font-bold">{timerState.totalRounds}</span>
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={localTotalRounds}
                      onChange={(e) => handleSettingsChange('rounds', e.target.value)}
                      className="text-center text-lg font-semibold"
                      placeholder="أي عدد تريده..."
                    />
                  </div>

                  {/* Deep Focus Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-l from-primary/10 to-transparent border border-primary/20">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Zap className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <label className="text-sm font-medium block">تركيز عميق</label>
                        <span className="text-xs text-muted-foreground">تايمر بدون حد</span>
                      </div>
                    </div>
                    <Switch
                      checked={timerState.isDeepFocus}
                      onCheckedChange={toggleDeepFocus}
                    />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Main Timer Card */}
        <div className="glass-card p-8 neon-border animate-fade-in">
          <div className="text-center">
            {/* Phase indicator */}
            <div className="flex justify-center gap-4 mb-8">
              <div className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                timerState.currentPhase === 'focus' 
                  ? 'bg-primary text-primary-foreground neon-glow-subtle' 
                  : 'bg-muted text-muted-foreground'
              }`}>
                <Target className="w-4 h-4" />
                تركيز
              </div>
              <div className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                timerState.currentPhase === 'break' 
                  ? 'bg-accent text-accent-foreground neon-glow-subtle' 
                  : 'bg-muted text-muted-foreground'
              }`}>
                <Sparkles className="w-4 h-4" />
                راحة
              </div>
            </div>

            {/* Timer Circle with Progress Around It */}
            <div className="relative w-80 h-80 mx-auto mb-8">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background circle */}
                <circle
                  cx="160"
                  cy="160"
                  r={radius}
                  stroke="hsl(var(--muted))"
                  strokeWidth="12"
                  fill="none"
                />
                {/* Progress circle */}
                <circle
                  cx="160"
                  cy="160"
                  r={radius}
                  stroke="url(#timerGradient)"
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                  style={{ filter: 'drop-shadow(0 0 15px hsl(var(--primary)))' }}
                />
                {/* Glowing dot at progress end */}
                <circle
                  cx={160 + radius * Math.cos((getProgress() / 100) * 2 * Math.PI - Math.PI / 2)}
                  cy={160 + radius * Math.sin((getProgress() / 100) * 2 * Math.PI - Math.PI / 2)}
                  r="8"
                  fill="hsl(var(--primary))"
                  className="transition-all duration-500"
                  style={{ filter: 'drop-shadow(0 0 10px hsl(var(--primary)))' }}
                />
                <defs>
                  <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--accent))" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-bold gradient-text">
                  {timerState.isDeepFocus 
                    ? formatTime(timerState.deepFocusTime)
                    : formatTime(timerState.timeRemaining)
                  }
                </span>
                <span className="text-muted-foreground mt-2 text-sm">
                  {timerState.isDeepFocus 
                    ? 'تركيز عميق ∞' 
                    : `الجولة ${timerState.currentRound} من ${timerState.totalRounds}`
                  }
                </span>
              </div>
            </div>

            {/* Round Progress Dots */}
            {!timerState.isDeepFocus && (
              <div className="flex items-center justify-center gap-2 mb-8">
                {Array.from({ length: timerState.totalRounds }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full transition-all ${
                      i < timerState.currentRound
                        ? 'bg-primary shadow-lg shadow-primary/50'
                        : i === timerState.currentRound - 1
                        ? 'bg-primary animate-pulse'
                        : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button variant="outline" size="icon" onClick={resetTimer} className="w-14 h-14 rounded-2xl">
                <RotateCcw className="w-5 h-5" />
              </Button>
              
              {timerState.isRunning && !timerState.isPaused ? (
                <Button size="lg" variant="outline" onClick={pauseTimer} className="w-40 h-16 rounded-2xl text-lg gap-2">
                  <Pause className="w-6 h-6" />
                  إيقاف
                </Button>
              ) : (
                <Button 
                  size="lg" 
                  onClick={timerState.isPaused ? resumeTimer : startTimer}
                  className="w-40 h-16 rounded-2xl neon-glow-subtle text-lg gap-2"
                >
                  <Play className="w-6 h-6" />
                  {timerState.isPaused ? 'استمرار' : 'ابدأ'}
                </Button>
              )}

              <Button 
                variant="outline" 
                size="icon" 
                onClick={skipPhase}
                disabled={!timerState.isRunning || timerState.isDeepFocus}
                className="w-14 h-14 rounded-2xl"
              >
                <SkipForward className="w-5 h-5" />
              </Button>

              <Button variant="outline" size="icon" onClick={() => setFocusMode(true)} className="w-14 h-14 rounded-2xl">
                <Maximize2 className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Students Online */}
          <div 
            className="glass-card p-6 cursor-pointer card-hover animate-fade-in animation-delay-200"
            onClick={() => setShowMotivation(true)}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center pulse-glow">
                <Users className="w-8 h-8 text-primary" />
              </div>
              <div>
                <span className="text-3xl font-bold gradient-text">{studentsCount}</span>
                <p className="text-muted-foreground">طالب يذاكر الآن</p>
              </div>
            </div>
          </div>

          {/* Quick Whiteboard Access */}
          <Link to="/whiteboard" className="block">
            <div className="glass-card p-6 card-hover animate-fade-in animation-delay-300 h-full">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-accent/15 flex items-center justify-center">
                  <PenTool className="w-8 h-8 text-accent" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold">السبورة اللانهائية</h3>
                  <p className="text-muted-foreground text-sm">ارسم وخطط أفكارك</p>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Sound Player */}
      <SoundPlayer />

      {/* Motivation Popup */}
      {showMotivation && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowMotivation(false)}
        >
          <div 
            className="glass-card p-8 max-w-md text-center neon-border animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-5">
              <Sparkles className="w-10 h-10 text-primary animate-pulse" />
            </div>
            <h3 className="text-2xl font-bold mb-3">استمر! أنت رائع! 💪</h3>
            <p className="text-muted-foreground mb-6">
              {studentsCount} طالب يشاركونك هذه اللحظة. معاً نحو التفوق!
            </p>
            <Button onClick={() => setShowMotivation(false)} className="neon-glow-subtle rounded-xl">
              شكراً للتحفيز! 🚀
            </Button>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default StudyRoomsPage;
