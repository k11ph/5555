import React from 'react';
import { Flame, Target, Clock, Trophy } from 'lucide-react';

interface DailyProgressProps {
  streak: number;
  tasksCompleted: number;
  totalTasks: number;
  studyMinutes: number;
}

export const DailyProgress: React.FC<DailyProgressProps> = ({
  streak,
  tasksCompleted,
  totalTasks,
  studyMinutes,
}) => {
  const progressPercent = totalTasks > 0 ? (tasksCompleted / totalTasks) * 100 : 0;
  
  return (
    <div className="glass-card p-6 animate-fade-in animation-delay-400">
      <h3 className="font-bold text-lg mb-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
          <Trophy className="w-5 h-5 text-primary" />
        </div>
        تقدمك اليوم
      </h3>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Streak */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center mb-2">
            <Flame className="w-8 h-8 text-orange-500" />
          </div>
          <span className="text-2xl font-bold text-orange-500">{streak}</span>
          <p className="text-xs text-muted-foreground">أيام متتالية</p>
        </div>

        {/* Tasks */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-2">
            <Target className="w-8 h-8 text-primary" />
          </div>
          <span className="text-2xl font-bold text-primary">{tasksCompleted}/{totalTasks}</span>
          <p className="text-xs text-muted-foreground">مهام مكتملة</p>
        </div>

        {/* Study Time */}
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center mb-2">
            <Clock className="w-8 h-8 text-green-500" />
          </div>
          <span className="text-2xl font-bold text-green-500">{studyMinutes}</span>
          <p className="text-xs text-muted-foreground">دقيقة مذاكرة</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">تقدم اليوم</span>
          <span className="font-semibold gradient-text">{Math.round(progressPercent)}%</span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out neon-glow-subtle"
            style={{
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)))',
            }}
          />
        </div>
      </div>
    </div>
  );
};
