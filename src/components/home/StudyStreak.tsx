import React from 'react';
import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StudyStreakProps {
  streak: number;
  weekData: { day: string; completed: boolean }[];
}

export const StudyStreak: React.FC<StudyStreakProps> = ({ streak, weekData }) => {
  return (
    <div className="glass-card p-6 animate-fade-in animation-delay-500">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-bold text-lg flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center">
            <Flame className="w-5 h-5 text-orange-500" />
          </div>
          سلسلة المذاكرة
        </h3>
        <div className="flex items-center gap-2">
          <Flame className="w-6 h-6 text-orange-500 animate-pulse" />
          <span className="text-2xl font-bold text-orange-500">{streak}</span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekData.map((day, index) => (
          <div key={index} className="text-center">
            <div
              className={cn(
                'w-10 h-10 mx-auto rounded-xl flex items-center justify-center mb-1 transition-all',
                day.completed
                  ? 'bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/30'
                  : 'bg-muted/50 text-muted-foreground'
              )}
            >
              {day.completed ? (
                <Flame className="w-5 h-5" />
              ) : (
                <span className="text-xs">-</span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">{day.day}</span>
          </div>
        ))}
      </div>

      <p className="text-center text-sm text-muted-foreground mt-4">
        {streak > 0
          ? `استمر! أنت على المسار الصحيح 🔥`
          : `ابدأ اليوم لبناء سلسلتك!`}
      </p>
    </div>
  );
};
