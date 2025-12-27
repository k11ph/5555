import React, { useState, useEffect } from 'react';
import { motivationalQuotes } from '@/lib/constants';
import { useUser } from '@/contexts/UserContext';
import { useTimer } from '@/contexts/TimerContext';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { FloatingParticles } from '@/components/ui/floating-particles';
import { RefreshCw, Users, Sparkles, BookOpen, Target, Layers, ArrowLeft, Zap, Trophy, Coffee, PenTool, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const HomePage: React.FC = () => {
  const { user } = useUser();
  const { timerState } = useTimer();
  const [currentQuote, setCurrentQuote] = useState(
    motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]
  );
  const [isQuoteChanging, setIsQuoteChanging] = useState(false);
  const [studentsOnline, setStudentsOnline] = useState(0);
  const [showMotivationalPopup, setShowMotivationalPopup] = useState(false);

  // Get study minutes from timer - only focus time
  const getStudyMinutes = () => {
    const savedStudyTime = localStorage.getItem('krony-total-study-time');
    const totalSeconds = savedStudyTime ? parseInt(savedStudyTime, 10) : 0;
    return Math.floor(totalSeconds / 60);
  };

  const [studyMinutes, setStudyMinutes] = useState(getStudyMinutes);

  // Update study time when timer is in focus phase
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (timerState.isRunning && !timerState.isPaused && timerState.currentPhase === 'focus') {
      interval = setInterval(() => {
        const current = parseInt(localStorage.getItem('krony-total-study-time') || '0', 10);
        localStorage.setItem('krony-total-study-time', String(current + 1));
        setStudyMinutes(Math.floor((current + 1) / 60));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerState.isRunning, timerState.isPaused, timerState.currentPhase]);

  // Get completed tasks count
  const getCompletedTasksCount = () => {
    try {
      const tasks = JSON.parse(localStorage.getItem('krony-tasks') || '[]');
      return tasks.filter((t: any) => t.completed).length;
    } catch {
      return 0;
    }
  };

  // Get streak days
  const getStreakDays = () => {
    try {
      const streak = localStorage.getItem('krony-streak');
      return streak ? parseInt(streak, 10) : 0;
    } catch {
      return 0;
    }
  };

  const [completedTasks] = useState(getCompletedTasksCount);
  const [streakDays] = useState(getStreakDays);

  useEffect(() => {
    const updateStudentCount = () => {
      setStudentsOnline(Math.floor(Math.random() * 150) + 50);
    };
    updateStudentCount();
    const interval = setInterval(updateStudentCount, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const changeQuote = () => {
    setIsQuoteChanging(true);
    setTimeout(() => {
      const newQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
      setCurrentQuote(newQuote);
      setIsQuoteChanging(false);
    }, 300);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير';
    if (hour < 17) return 'مساء الخير';
    return 'مساء النور';
  };

  const getTimeOfDayIcon = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '🌅';
    if (hour < 17) return '☀️';
    return '🌙';
  };

  const formatStudyHours = (minutes: number) => {
    const hours = minutes / 60;
    return hours.toFixed(1);
  };

  const quickActions = [
    { icon: BookOpen, label: 'ابدأ المذاكرة', desc: 'تايمر بومودورو مع أصوات', path: '/study-rooms', gradient: 'from-[hsl(var(--primary))] to-[hsl(var(--accent))]' },
    { icon: Target, label: 'مهامي', desc: 'نظّم يومك بذكاء', path: '/tasks', gradient: 'from-purple-500 to-pink-500' },
    { icon: Layers, label: 'فلاش كارد', desc: 'راجع معلوماتك بسرعة', path: '/flashcards', gradient: 'from-orange-500 to-amber-500' },
    { icon: PenTool, label: 'السبورة', desc: 'ارسم وخطط أفكارك', path: '/whiteboard', gradient: 'from-green-500 to-emerald-500' },
  ];

  return (
    <MainLayout>
      <FloatingParticles />
      
      <div className="max-w-6xl mx-auto space-y-8 relative z-10">
        {/* Welcome Header */}
        <div className="text-center space-y-4 animate-fade-in py-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 text-sm text-muted-foreground mb-4">
            <span>{format(new Date(), 'EEEE، d MMMM yyyy', { locale: ar })}</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
            {getGreeting()}، <span className="gradient-text">{user?.name || 'المذاكر'}</span>! 
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-xl mx-auto">
            هل أنت جاهز لجلسة مذاكرة مثمرة؟ دعنا نبدأ! 🚀
          </p>
        </div>

        {/* Motivational Quote Card */}
        <div 
          className="motivation-card p-8 md:p-10 text-center cursor-pointer card-hover animate-fade-in animation-delay-100 relative overflow-hidden"
          onClick={changeQuote}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <blockquote 
              className={`text-2xl md:text-3xl lg:text-4xl font-semibold leading-relaxed transition-all duration-300 ${
                isQuoteChanging ? 'opacity-0 transform scale-95' : 'opacity-100 transform scale-100'
              }`}
            >
              "{currentQuote}"
            </blockquote>
            <button
              onClick={(e) => {
                e.stopPropagation();
                changeQuote();
              }}
              className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-muted/50 text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all border border-transparent hover:border-primary/30"
            >
              <RefreshCw className={`w-4 h-4 ${isQuoteChanging ? 'animate-spin' : ''}`} />
              اقتباس جديد
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in animation-delay-200">
          {/* Students Online */}
          <div 
            className="glass-card p-5 cursor-pointer card-hover group"
            onClick={() => setShowMotivationalPopup(true)}
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center pulse-glow group-hover:scale-110 transition-transform">
                <Users className="w-7 h-7 text-primary" />
              </div>
              <div>
                <span className="text-3xl font-bold gradient-text">{studentsOnline}</span>
                <p className="text-xs text-muted-foreground">طالب يذاكر الآن</p>
              </div>
            </div>
          </div>

          {/* Today's Study Time */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-green-500/15 flex items-center justify-center">
                <Zap className="w-7 h-7 text-green-500" />
              </div>
              <div>
                <span className="text-3xl font-bold text-green-500">{formatStudyHours(studyMinutes)}</span>
                <p className="text-xs text-muted-foreground">ساعة مذاكرة</p>
              </div>
            </div>
          </div>

          {/* Tasks Completed */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-accent/15 flex items-center justify-center">
                <Trophy className="w-7 h-7 text-accent" />
              </div>
              <div>
                <span className="text-3xl font-bold text-accent">{completedTasks}</span>
                <p className="text-xs text-muted-foreground">مهمة مكتملة</p>
              </div>
            </div>
          </div>

          {/* Streak */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-orange-500/15 flex items-center justify-center">
                <Coffee className="w-7 h-7 text-orange-500" />
              </div>
              <div>
                <span className="text-3xl font-bold text-orange-500">{streakDays}</span>
                <p className="text-xs text-muted-foreground">سلسلة أيام</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-fade-in animation-delay-300">
          {quickActions.map((action) => (
            <Link key={action.path} to={action.path} className="block">
              <div className="quick-action group h-full">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${action.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
                  <action.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-bold text-xl mb-1">{action.label}</h3>
                <p className="text-sm text-muted-foreground mb-3">{action.desc}</p>
                <div className="flex items-center gap-1 text-primary text-sm font-medium group-hover:gap-2 transition-all">
                  <span>ابدأ الآن</span>
                  <ArrowLeft className="w-4 h-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Study Tips */}
        <div className="glass-card p-6 animate-fade-in animation-delay-600">
          <h3 className="font-bold text-lg mb-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            نصائح للمذاكرة الفعالة
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { tip: 'قسّم وقت المذاكرة لفترات قصيرة مع استراحات منتظمة', emoji: '⏰' },
              { tip: 'اختر مكاناً هادئاً ومريحاً ومضاءً جيداً للمذاكرة', emoji: '🪑' },
              { tip: 'ابتعد عن الهاتف والإشعارات والمشتتات الأخرى', emoji: '📵' },
              { tip: 'راجع ما تعلمته بشكل دوري باستخدام الفلاش كارد', emoji: '🔄' },
            ].map((item, index) => (
              <div key={index} className="flex items-start gap-4 p-4 rounded-2xl bg-muted/30 hover:bg-muted/50 transition-colors group">
                <div className="w-12 h-12 rounded-xl bg-background flex items-center justify-center shrink-0 text-2xl group-hover:scale-110 transition-transform">
                  {item.emoji}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed pt-2">{item.tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Motivational Popup */}
      {showMotivationalPopup && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowMotivationalPopup(false)}
        >
          <div 
            className="glass-card p-8 max-w-md text-center neon-border animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-5">
              <Sparkles className="w-10 h-10 text-primary animate-pulse" />
            </div>
            <h3 className="text-2xl font-bold mb-3">أنت لست وحدك! 💪</h3>
            <p className="text-muted-foreground mb-6">
              <span className="font-bold text-primary">{studentsOnline}</span> طالب يذاكرون معك الآن. استمر في المذاكرة وكن جزءاً من مجتمع المتفوقين!
            </p>
            <Button onClick={() => setShowMotivationalPopup(false)} className="neon-glow-subtle rounded-xl">
              حسناً، لنكمل! 🚀
            </Button>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default HomePage;