import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Volume2, VolumeX, X, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ambientSounds, soundCategories } from '@/lib/constants';

interface ActiveSound {
  id: string;
  audio: HTMLAudioElement;
  volume: number;
}

const SoundPlayer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSounds, setActiveSounds] = useState<ActiveSound[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('nature');
  const [masterVolume, setMasterVolume] = useState(0.7);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeSounds.forEach(s => {
        s.audio.pause();
        s.audio.src = '';
      });
    };
  }, []);

  // Update master volume
  useEffect(() => {
    activeSounds.forEach(s => {
      s.audio.volume = s.volume * masterVolume;
    });
  }, [masterVolume]);

  const toggleSound = (soundId: string) => {
    const existing = activeSounds.find(s => s.id === soundId);
    
    if (existing) {
      // Stop sound
      existing.audio.pause();
      existing.audio.src = '';
      setActiveSounds(prev => prev.filter(s => s.id !== soundId));
    } else {
      // Start sound
      const sound = ambientSounds.find(s => s.id === soundId);
      if (sound) {
        const audio = new Audio(sound.url);
        audio.loop = true;
        audio.volume = 0.7 * masterVolume;
        audio.play().catch(console.error);
        
        setActiveSounds(prev => [...prev, { id: soundId, audio, volume: 0.7 }]);
      }
    }
  };

  const updateSoundVolume = (soundId: string, volume: number) => {
    setActiveSounds(prev => prev.map(s => {
      if (s.id === soundId) {
        s.audio.volume = volume * masterVolume;
        return { ...s, volume };
      }
      return s;
    }));
  };

  const stopAllSounds = () => {
    activeSounds.forEach(s => {
      s.audio.pause();
      s.audio.src = '';
    });
    setActiveSounds([]);
  };

  const filteredSounds = ambientSounds.filter(s => s.category === selectedCategory);

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button 
            size="lg" 
            className={cn(
              "rounded-2xl w-14 h-14 shadow-xl transition-all duration-300",
              activeSounds.length > 0 ? 'pulse-glow bg-primary' : 'bg-muted hover:bg-primary'
            )}
          >
            {activeSounds.length > 0 ? (
              <Volume2 className="w-6 h-6" />
            ) : (
              <VolumeX className="w-6 h-6" />
            )}
            {activeSounds.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground rounded-full text-xs font-bold flex items-center justify-center">
                {activeSounds.length}
              </span>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-96 p-0 glass-card border-0">
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-5 border-b border-border/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold gradient-text">أصوات التركيز</h2>
                {activeSounds.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={stopAllSounds} className="text-destructive hover:text-destructive">
                    <X className="w-4 h-4 ml-1" />
                    إيقاف الكل
                  </Button>
                )}
              </div>
              
              {/* Master Volume */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                <Volume2 className="w-5 h-5 text-muted-foreground" />
                <Slider
                  value={[masterVolume * 100]}
                  onValueChange={([v]) => setMasterVolume(v / 100)}
                  max={100}
                  className="flex-1"
                />
                <span className="text-sm font-medium w-10">{Math.round(masterVolume * 100)}%</span>
              </div>
            </div>

            {/* Categories */}
            <div className="px-5 py-3 border-b border-border/30">
              <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1">
                {soundCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-xl transition-all whitespace-nowrap",
                      selectedCategory === cat.id 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                    )}
                  >
                    <span className="text-lg">{cat.icon}</span>
                    <span className="text-sm font-medium">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Sound Grid */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
              <div className="grid grid-cols-2 gap-3">
                {filteredSounds.map((sound) => {
                  const isActive = activeSounds.some(s => s.id === sound.id);
                  const activeSound = activeSounds.find(s => s.id === sound.id);
                  
                  return (
                    <div
                      key={sound.id}
                      className={cn('sound-card', isActive && 'active')}
                    >
                      <button
                        onClick={() => toggleSound(sound.id)}
                        className="w-full text-center mb-2"
                      >
                        <span className="text-3xl block mb-2">{sound.icon}</span>
                        <span className="text-sm font-medium">{sound.name}</span>
                      </button>
                      
                      {isActive && activeSound && (
                        <div className="mt-2 pt-2 border-t border-border/50">
                          <Slider
                            value={[activeSound.volume * 100]}
                            onValueChange={([v]) => updateSoundVolume(sound.id, v / 100)}
                            max={100}
                            className="w-full"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Sounds */}
            {activeSounds.length > 0 && (
              <div className="p-4 border-t border-border/30 bg-muted/30">
                <p className="text-xs text-muted-foreground mb-2">قيد التشغيل:</p>
                <div className="flex flex-wrap gap-2">
                  {activeSounds.map(s => {
                    const sound = ambientSounds.find(as => as.id === s.id);
                    return (
                      <div key={s.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/20 text-primary text-xs font-medium">
                        <span>{sound?.icon}</span>
                        <span>{sound?.name}</span>
                        <button onClick={() => toggleSound(s.id)} className="ml-1 hover:text-destructive">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default SoundPlayer;
