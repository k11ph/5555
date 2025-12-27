import React, { useState, useEffect, useRef } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useUser } from '@/contexts/UserContext';
import { useTheme, Theme, ThemeVariant } from '@/contexts/ThemeContext';
import { animeAvatars } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  User,
  Palette,
  Moon,
  Sun,
  Bell,
  ImagePlus,
  Check,
  ExternalLink,
  Loader2,
  Sparkles,
  Trees,
  Waves,
  Coffee,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const SettingsPage: React.FC = () => {
  const { user, updateUser } = useUser();
  const { theme, themeVariant, setTheme, setThemeVariant } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || '');
  const [telegramCode, setTelegramCode] = useState('');
  const [isPolling, setIsPolling] = useState(false);
  const [telegramConnected, setTelegramConnected] = useState(user?.telegramConnected || false);
  const [autoDeleteTasks, setAutoDeleteTasks] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const themeVariants: { id: ThemeVariant; name: string; icon: React.ElementType; color: string }[] = [
    { id: 'default', name: 'كلاسيكي', icon: Sparkles, color: 'hsl(250, 85%, 60%)' },
    { id: 'forest', name: 'غابة', icon: Trees, color: 'hsl(150, 70%, 40%)' },
    { id: 'ocean', name: 'محيط', icon: Waves, color: 'hsl(200, 80%, 50%)' },
    { id: 'coffee', name: 'قهوة', icon: Coffee, color: 'hsl(30, 60%, 45%)' },
  ];

  useEffect(() => {
    const saved = localStorage.getItem('krony-auto-delete-tasks');
    if (saved) {
      setAutoDeleteTasks(saved === 'true');
    }
    
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  const handleAutoDeleteChange = (enabled: boolean) => {
    setAutoDeleteTasks(enabled);
    localStorage.setItem('krony-auto-delete-tasks', enabled.toString());
    toast.success(enabled ? 'تم تفعيل الحذف التلقائي للمهام' : 'تم إلغاء الحذف التلقائي');
  };

  const handleSaveName = () => {
    if (name.trim()) {
      updateUser({ name: name.trim() });
      toast.success('تم حفظ الاسم بنجاح');
    }
  };

  const handleAvatarSelect = (avatarUrl: string) => {
    setSelectedAvatar(avatarUrl);
    updateUser({ avatar: avatarUrl });
    toast.success('تم تغيير الصورة الرمزية');
  };

  const handleCustomAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('حجم الصورة كبير جداً. الحد الأقصى 5MB');
        return;
      }

      if (!file.type.startsWith('image/')) {
        toast.error('يرجى اختيار ملف صورة صالح');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxSize = 400;
          let width = img.width;
          let height = img.height;
          
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = (height / width) * maxSize;
              width = maxSize;
            } else {
              width = (width / height) * maxSize;
              height = maxSize;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
            setSelectedAvatar(resizedDataUrl);
            updateUser({ avatar: resizedDataUrl });
            toast.success('تم رفع الصورة بنجاح');
          }
        };
        img.onerror = () => {
          toast.error('فشل تحميل الصورة. يرجى المحاولة مرة أخرى');
        };
        img.src = dataUrl;
      };
      reader.onerror = () => {
        toast.error('فشل قراءة الملف. يرجى المحاولة مرة أخرى');
      };
      reader.readAsDataURL(file);
    }
  };

  const generateTelegramCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setTelegramCode(code);
    return code;
  };

  const startTelegramConnection = () => {
    const code = generateTelegramCode();
    setIsPolling(true);

    window.open(`https://t.me/Khaledp11eee_bot?start=${code}`, '_blank');

    let attempts = 0;
    const maxAttempts = 40;

    pollingRef.current = setInterval(async () => {
      attempts++;

      if (attempts >= maxAttempts) {
        if (pollingRef.current) clearInterval(pollingRef.current);
        setIsPolling(false);
        toast.error('انتهت المهلة. يرجى المحاولة مرة أخرى');
        return;
      }

      try {
        const botToken = '8451805698:AAHAXsqb68bAgvSef4NkNQkJUOAFXWldZGA';
        const url = `https://api.allorigins.win/raw?url=${encodeURIComponent(
          `https://api.telegram.org/bot${botToken}/getUpdates?offset=-10`
        )}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.ok && data.result) {
          for (const update of data.result) {
            const message = update.message;
            if (message?.text?.includes(code)) {
              const chatId = message.chat.id.toString();
              updateUser({ telegramChatId: chatId, telegramConnected: true });
              setTelegramConnected(true);

              if (pollingRef.current) clearInterval(pollingRef.current);
              setIsPolling(false);

              await fetch(
                `https://api.allorigins.win/raw?url=${encodeURIComponent(
                  `https://api.telegram.org/bot${botToken}/sendMessage?chat_id=${chatId}&text=✅ تم ربط حسابك بنجاح! ستصلك إشعارات المهام هنا.`
                )}`
              );

              toast.success('تم ربط حساب تلجرام بنجاح! 🎉');
              return;
            }
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 3000);
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold gradient-text">الإعدادات</h1>
          <p className="text-muted-foreground">خصص تجربتك حسب رغبتك</p>
        </div>

        {/* Profile Section */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <User className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">الملف الشخصي</h2>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">الاسم</label>
            <div className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك..."
                dir="rtl"
                className="flex-1"
              />
              <Button onClick={handleSaveName} size="sm">
                حفظ
              </Button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">الصورة الرمزية</label>
            <div className="flex items-center gap-3 mb-3">
              <img
                src={selectedAvatar || user?.avatar || 'https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=default'}
                alt="Avatar"
                className="w-16 h-16 rounded-full ring-2 ring-primary/50 object-cover bg-muted"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = 'https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=default';
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCustomAvatar}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="gap-2"
              >
                <ImagePlus className="w-4 h-4" />
                رفع صورة
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mb-2">أو اختر من الصور الجاهزة:</p>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 p-2 rounded-lg bg-muted/30 max-h-24 overflow-y-auto">
              {animeAvatars.map((avatar) => (
                <button
                  key={avatar.id}
                  onClick={() => handleAvatarSelect(avatar.url)}
                  className={cn(
                    'relative p-0.5 rounded-lg transition-all',
                    selectedAvatar === avatar.url
                      ? 'ring-2 ring-primary scale-105'
                      : 'hover:bg-muted/50'
                  )}
                >
                  <img
                    src={avatar.url}
                    alt={avatar.name}
                    className="w-full aspect-square rounded-md"
                  />
                  {selectedAvatar === avatar.url && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full flex items-center justify-center">
                      <Check className="w-2 h-2 text-primary-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Theme Section */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <Palette className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">المظهر</h2>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">الوضع</label>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('light')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all',
                  theme === 'light'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/80'
                )}
              >
                <Sun className="w-4 h-4" />
                فاتح
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 p-3 rounded-lg transition-all',
                  theme === 'dark'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/80'
                )}
              >
                <Moon className="w-4 h-4" />
                داكن
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">نمط الألوان</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {themeVariants.map((variant) => (
                <button
                  key={variant.id}
                  onClick={() => setThemeVariant(variant.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-lg transition-all',
                    themeVariant === variant.id
                      ? 'ring-2 ring-primary bg-primary/10'
                      : 'bg-muted hover:bg-muted/80'
                  )}
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${variant.color}20` }}
                  >
                    <variant.icon className="w-5 h-5" style={{ color: variant.color }} />
                  </div>
                  <span className="text-xs font-medium">{variant.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tasks Settings */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <Trash2 className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">إعدادات المهام</h2>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-destructive/20 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-destructive" />
              </div>
              <div>
                <span className="text-sm font-medium block">حذف المهام تلقائياً</span>
                <span className="text-xs text-muted-foreground">حذف المنجزة بعد يوم</span>
              </div>
            </div>
            <Switch
              checked={autoDeleteTasks}
              onCheckedChange={handleAutoDeleteChange}
            />
          </div>
        </div>

        {/* Telegram Section */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border">
            <Bell className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">ربط تلجرام</h2>
          </div>

          {telegramConnected ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/30">
              <Check className="w-5 h-5 text-green-500" />
              <div>
                <p className="font-medium text-green-500 text-sm">مربوط بنجاح!</p>
                <p className="text-xs text-muted-foreground">
                  ستصلك إشعارات المهام على تلجرام
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                اربط حسابك بتلجرام لتصلك تذكيرات المهام
              </p>

              {telegramCode ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">رمز التحقق</p>
                    <p className="text-2xl font-bold tracking-widest">{telegramCode}</p>
                  </div>

                  {isPolling && (
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري انتظار الربط...
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => window.open(`https://t.me/Khaledp11eee_bot?start=${telegramCode}`, '_blank')}
                  >
                    <ExternalLink className="w-4 h-4 ml-2" />
                    فتح البوت
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={startTelegramConnection}
                  className="w-full"
                  disabled={isPolling}
                >
                  {isPolling ? (
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  ) : (
                    <Bell className="w-4 h-4 ml-2" />
                  )}
                  ربط تلجرام
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsPage;