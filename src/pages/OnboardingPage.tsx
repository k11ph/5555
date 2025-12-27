import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@/contexts/UserContext';
import { animeAvatars, studyIcons } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sparkles, ArrowLeft, Check } from 'lucide-react';

const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, setOnboarded } = useUser();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('');

  const allAvatars = [...animeAvatars, ...studyIcons];

  const handleComplete = () => {
    if (name.trim() && selectedAvatar) {
      setUser({
        name: name.trim(),
        avatar: selectedAvatar,
        isOnboarded: true,
        role: 'admin',
      });
      setOnboarded(true);
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl animate-pulse animation-delay-500" />

      <div className="glass-card p-8 w-full max-w-2xl relative z-10 neon-border">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-4">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-2">مرحباً بك في كروني!</h1>
          <p className="text-muted-foreground">دعنا نتعرف عليك لنبدأ رحلة المذاكرة معاً</p>
        </div>

        {step === 1 && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-sm font-medium mb-2">ما هو اسمك؟</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أدخل اسمك هنا..."
                className="text-lg py-6 bg-background/50 border-primary/30 focus:border-primary focus-neon"
                dir="rtl"
              />
            </div>
            <Button
              onClick={() => name.trim() && setStep(2)}
              disabled={!name.trim()}
              className="w-full py-6 text-lg neon-glow-subtle"
            >
              التالي
              <ArrowLeft className="mr-2 w-5 h-5" />
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-sm font-medium mb-4">اختر صورتك الرمزية</label>
              <div className="grid grid-cols-5 gap-3 max-h-80 overflow-y-auto custom-scrollbar p-2">
                {allAvatars.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => setSelectedAvatar(avatar.url)}
                    className={`relative p-2 rounded-xl transition-all duration-300 ${
                      selectedAvatar === avatar.url
                        ? 'ring-2 ring-primary neon-glow-subtle scale-105'
                        : 'hover:bg-muted/50 hover:scale-105'
                    }`}
                  >
                    <img
                      src={avatar.url}
                      alt={avatar.name}
                      className="w-full aspect-square rounded-lg"
                    />
                    {selectedAvatar === avatar.url && (
                      <div className="absolute -top-1 -right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}
                    <span className="text-xs mt-1 block text-center truncate">{avatar.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1 py-6"
              >
                السابق
              </Button>
              <Button
                onClick={handleComplete}
                disabled={!selectedAvatar}
                className="flex-1 py-6 text-lg neon-glow-subtle"
              >
                ابدأ الآن!
                <Sparkles className="mr-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Progress indicator */}
        <div className="flex justify-center gap-2 mt-6">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                s === step ? 'bg-primary w-8' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;
