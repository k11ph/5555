import React, { useState, useEffect, useRef, useMemo } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useUser } from '@/contexts/UserContext';
import { taskIcons } from '@/lib/constants';
import {
  Plus,
  Edit2,
  Trash2,
  Check,
  Clock,
  Bell,
  RotateCcw,
  Tag,
  Send,
  CalendarDays,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface Task {
  id: string;
  title: string;
  details: string;
  category: string;
  icon: string;
  color: string;
  dueDate?: string;
  dueTime?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  telegramNotify: boolean;
  spacedRepetition: boolean;
  repetitionCount: number;
  nextReviewDate?: string;
  notificationSent?: boolean;
  reviewNotificationsSent?: number[];
}

const TasksPage: React.FC = () => {
  const { user } = useUser();
  const isAdmin = user?.role === 'admin';
  const notificationCheckRef = useRef<NodeJS.Timeout | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [autoDeleteEnabled, setAutoDeleteEnabled] = useState(false);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [formData, setFormData] = useState({
    title: '',
    details: '',
    category: '',
    icon: '📚',
    color: 'hsl(200, 80%, 50%)',
    dueDate: '',
    dueTime: '',
    telegramNotify: false,
    spacedRepetition: false,
  });

  // Load tasks and settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('krony-tasks');
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load tasks:', e);
      }
    }

    const autoDelete = localStorage.getItem('krony-auto-delete-tasks');
    if (autoDelete) {
      setAutoDeleteEnabled(autoDelete === 'true');
    }
  }, []);

  // Save tasks to localStorage
  useEffect(() => {
    localStorage.setItem('krony-tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Save auto-delete setting
  useEffect(() => {
    localStorage.setItem('krony-auto-delete-tasks', autoDeleteEnabled.toString());
  }, [autoDeleteEnabled]);

  // Auto-delete completed tasks after 1 day (except spaced repetition tasks)
  useEffect(() => {
    if (!autoDeleteEnabled) return;

    const checkAutoDelete = () => {
      const now = new Date();
      setTasks(prev => prev.filter(task => {
        // Don't delete if not completed
        if (!task.completed) return true;

        // Don't delete spaced repetition tasks until all reviews are done
        if (task.spacedRepetition && task.repetitionCount < 5) return true;

        // Delete if completed more than 1 day ago
        if (task.completedAt) {
          const completedDate = new Date(task.completedAt);
          const diff = now.getTime() - completedDate.getTime();
          const daysDiff = diff / (1000 * 60 * 60 * 24);
          if (daysDiff >= 1) {
            return false;
          }
        }
        return true;
      }));
    };

    checkAutoDelete();
    const interval = setInterval(checkAutoDelete, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [autoDeleteEnabled]);

  // Check for due notifications and spaced repetition reviews
  useEffect(() => {
    const spacedRepetitionDays = [0, 1, 3, 7, 14, 30];

    const checkNotifications = async () => {
      const now = new Date();

      setTasks(prev => {
        let updated = [...prev];

        prev.forEach((task) => {
          // Check spaced repetition reviews
          if (task.spacedRepetition && task.telegramNotify && task.dueDate && task.dueTime) {
            const createdDate = new Date(task.createdAt);
            const dueTime = task.dueTime.split(':');
            const sentNotifications = task.reviewNotificationsSent || [];

            for (let i = 0; i < spacedRepetitionDays.length; i++) {
              if (sentNotifications.includes(i)) continue;

              const reviewDate = new Date(createdDate);
              reviewDate.setDate(reviewDate.getDate() + spacedRepetitionDays[i]);
              reviewDate.setHours(parseInt(dueTime[0]), parseInt(dueTime[1]), 0, 0);

              // Check if it's time for this review notification
              const timeDiff = now.getTime() - reviewDate.getTime();
              if (timeDiff >= 0 && timeDiff < 60000) { // Within 1 minute
                sendTelegramNotification(task, 'review', i + 1);
                updated = updated.map(t =>
                  t.id === task.id
                    ? { ...t, reviewNotificationsSent: [...sentNotifications, i] }
                    : t
                );
              }
            }
          }

          // Regular task notifications
          if (!task.completed && !task.notificationSent && task.telegramNotify) {
            if (task.dueDate && task.dueTime && !task.spacedRepetition) {
              const dueDateTime = new Date(`${task.dueDate}T${task.dueTime}`);
              const timeDiff = dueDateTime.getTime() - now.getTime();

              if (timeDiff <= 5 * 60 * 1000 && timeDiff > -60 * 1000) {
                sendTelegramNotification(task, 'due');
                updated = updated.map(t =>
                  t.id === task.id ? { ...t, notificationSent: true } : t
                );
              }
            }
          }
        });

        return updated;
      });
    };

    // Check for tasks that need to be unchecked for review
    const checkReviews = () => {
      const now = new Date();

      setTasks(prev => prev.map(task => {
        if (!task.spacedRepetition || !task.completed || !task.nextReviewDate) return task;

        const reviewDate = new Date(task.nextReviewDate);
        if (reviewDate <= now) {
          // Time for review - uncheck the task
          return { ...task, completed: false, notificationSent: false };
        }
        return task;
      }));
    };

    // Initial check
    checkNotifications();
    checkReviews();

    // Set up interval for periodic checks
    notificationCheckRef.current = setInterval(() => {
      checkNotifications();
      checkReviews();
    }, 60000);

    return () => {
      if (notificationCheckRef.current) {
        clearInterval(notificationCheckRef.current);
      }
    };
  }, [user?.telegramChatId]); // Removed 'tasks' from dependencies to prevent infinite loop

  const spacedRepetitionDays = [1, 3, 7, 14, 30];

  const calculateNextReview = (createdAt: string, repetitionCount: number): string => {
    const created = new Date(createdAt);
    const daysToAdd = spacedRepetitionDays[Math.min(repetitionCount, spacedRepetitionDays.length - 1)];
    created.setDate(created.getDate() + daysToAdd);
    return created.toISOString();
  };

  const sendTelegramNotification = async (task: Task, type: 'due' | 'review' | 'manual', reviewNumber?: number) => {
    if (!user?.telegramChatId) {
      toast.error('يرجى ربط حساب تلجرام من الإعدادات');
      return;
    }

    const typeText = type === 'due'
      ? '⏰ حان موعد المهمة!'
      : type === 'review'
        ? `🔄 حان وقت المراجعة رقم ${reviewNumber || task.repetitionCount + 1}!`
        : '📋 مهمة جديدة';

    const message = `
${typeText}

${task.icon} *${task.title}*
📝 ${task.details || 'بدون تفاصيل'}
🏷️ التصنيف: ${task.category || 'عام'}
${task.dueDate ? `📅 الموعد: ${task.dueDate} ${task.dueTime || ''}` : ''}
${task.spacedRepetition ? `🔄 مراجعة رقم: ${reviewNumber || task.repetitionCount + 1}` : ''}

_من تطبيق كروني للمذاكرة_
    `.trim();

    try {
      const botToken = '8451805698:AAHAXsqb68bAgvSef4NkNQkJUOAFXWldZGA';
      const url = `https://api.allorigins.win/raw?url=${encodeURIComponent(
        `https://api.telegram.org/bot${botToken}/sendMessage?chat_id=${user.telegramChatId}&text=${encodeURIComponent(message)}&parse_mode=Markdown`
      )}`;

      await fetch(url);
      toast.success('تم إرسال الإشعار إلى تلجرام');
    } catch (error) {
      toast.error('فشل إرسال الإشعار');
    }
  };

  const handleSubmit = () => {
    if (!formData.title.trim()) {
      toast.error('يرجى إدخال عنوان المهمة');
      return;
    }

    // Validation for spaced repetition
    if (formData.spacedRepetition && !formData.dueDate) {
      toast.error('يرجى تحديد تاريخ المهمة لتفعيل التكرار المتباعد');
      return;
    }

    // Validation for telegram notification
    if (formData.telegramNotify && (!formData.dueDate || !formData.dueTime)) {
      toast.error('يرجى تحديد التاريخ والوقت لتفعيل إشعار تلجرام');
      return;
    }

    const now = new Date().toISOString();

    if (editingTask) {
      setTasks(tasks.map(t =>
        t.id === editingTask.id
          ? {
            ...t,
            ...formData,
            nextReviewDate: formData.spacedRepetition
              ? calculateNextReview(t.createdAt, t.repetitionCount)
              : undefined,
            notificationSent: false,
          }
          : t
      ));
      toast.success('تم تحديث المهمة بنجاح');
    } else {
      const newTask: Task = {
        id: Date.now().toString(),
        ...formData,
        completed: false,
        createdAt: now,
        repetitionCount: 0,
        nextReviewDate: formData.spacedRepetition ? calculateNextReview(now, 0) : undefined,
        notificationSent: false,
        reviewNotificationsSent: [],
      };
      setTasks([newTask, ...tasks]);
      toast.success('تمت إضافة المهمة بنجاح');
    }

    resetForm();
    setIsDialogOpen(false);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      details: '',
      category: '',
      icon: '📚',
      color: 'hsl(200, 80%, 50%)',
      dueDate: '',
      dueTime: '',
      telegramNotify: false,
      spacedRepetition: false,
    });
    setSelectedDate(undefined);
    setEditingTask(null);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      details: task.details,
      category: task.category,
      icon: task.icon,
      color: task.color,
      dueDate: task.dueDate || '',
      dueTime: task.dueTime || '',
      telegramNotify: task.telegramNotify,
      spacedRepetition: task.spacedRepetition,
    });
    if (task.dueDate) {
      setSelectedDate(new Date(task.dueDate));
    }
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
    toast.success('تم حذف المهمة');
  };

  const toggleComplete = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const completed = !t.completed;
        let updates: Partial<Task> = {
          completed,
          notificationSent: false,
          completedAt: completed ? new Date().toISOString() : undefined,
        };

        if (completed && t.spacedRepetition) {
          updates.repetitionCount = t.repetitionCount + 1;
          updates.nextReviewDate = calculateNextReview(t.createdAt, t.repetitionCount + 1);
        }

        return { ...t, ...updates };
      }
      return t;
    }));
  };

  // Tasks that need review (spaced repetition and review date has passed)
  const tasksToReview = tasks.filter(t =>
    t.spacedRepetition &&
    !t.completed &&
    t.nextReviewDate &&
    new Date(t.nextReviewDate) <= new Date()
  );

  // Sort tasks: review tasks first, then incomplete, then completed at the bottom
  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      // Review tasks first
      const aIsReview = a.spacedRepetition && !a.completed && a.nextReviewDate && new Date(a.nextReviewDate) <= new Date();
      const bIsReview = b.spacedRepetition && !b.completed && b.nextReviewDate && new Date(b.nextReviewDate) <= new Date();

      if (aIsReview && !bIsReview) return -1;
      if (!aIsReview && bIsReview) return 1;

      // Then incomplete tasks
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }

      return 0;
    });
  }, [tasks]);

  const formatDateDisplay = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'dd MMMM yyyy', { locale: ar });
    } catch {
      return dateStr;
    }
  };

  const isTaskReviewDue = (task: Task) => {
    return task.spacedRepetition &&
      !task.completed &&
      task.nextReviewDate &&
      new Date(task.nextReviewDate) <= new Date();
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold gradient-text">المهام</h1>
            <p className="text-muted-foreground">نظم مهامك وتابع تقدمك</p>
          </div>

          {isAdmin && (
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="neon-glow-subtle gap-2">
                  <Plus className="w-5 h-5" />
                  مهمة جديدة
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingTask ? 'تعديل المهمة' : 'إضافة مهمة جديدة'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-5 mt-4">
                  {/* Title */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">العنوان</label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="عنوان المهمة..."
                      dir="rtl"
                      className="text-base"
                    />
                  </div>

                  {/* Details */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">التفاصيل</label>
                    <Textarea
                      value={formData.details}
                      onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                      placeholder="تفاصيل المهمة..."
                      rows={3}
                      dir="rtl"
                    />
                  </div>

                  {/* Custom Category */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">التصنيف (اكتب التصنيف الذي تريده)</label>
                    <Input
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      placeholder="مثال: رياضيات، فيزياء، مشروع..."
                      dir="rtl"
                    />
                  </div>

                  {/* Icon Selection */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">الأيقونة</label>
                    <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-muted/30">
                      {taskIcons.map((icon) => (
                        <button
                          key={icon}
                          onClick={() => setFormData({ ...formData, icon })}
                          className={cn(
                            'w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all',
                            formData.icon === icon
                              ? 'bg-primary text-primary-foreground scale-110 shadow-lg'
                              : 'hover:bg-muted'
                          )}
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color Selection */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">لون الكارت</label>
                    <div className="flex gap-3">
                      {['hsl(200, 80%, 50%)', 'hsl(270, 70%, 55%)', 'hsl(150, 60%, 45%)', 'hsl(30, 80%, 50%)', 'hsl(0, 70%, 55%)', 'hsl(180, 70%, 45%)'].map((c) => (
                        <button
                          key={c}
                          onClick={() => setFormData({ ...formData, color: c })}
                          className={cn(
                            'w-10 h-10 rounded-xl transition-all',
                            formData.color === c ? 'scale-110 ring-2 ring-white shadow-lg' : 'hover:scale-105'
                          )}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Date & Time - Free Input */}
                  <div className="space-y-4">
                    <label className="text-sm font-medium block">التاريخ والوقت</label>
                    <div className="grid grid-cols-2 gap-3">
                      {/* Date Picker */}
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-right font-normal h-12",
                              !selectedDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarDays className="ml-2 h-5 w-5 text-primary" />
                            {selectedDate ? formatDateDisplay(selectedDate.toISOString()) : "اختر التاريخ"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                              setSelectedDate(date);
                              if (date) {
                                setFormData({ ...formData, dueDate: format(date, 'yyyy-MM-dd') });
                              }
                            }}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>

                      {/* Time Input - Free */}
                      <div className="relative">
                        <Input
                          type="time"
                          value={formData.dueTime}
                          onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
                          className="h-12 text-center text-lg"
                        />
                        <Clock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Switches */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-l from-primary/10 to-transparent border border-primary/20">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                          <Bell className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <span className="text-sm font-medium block">إشعار تلجرام</span>
                          <span className="text-xs text-muted-foreground">تنبيه تلقائي عند الموعد (يتطلب تحديد الوقت والتاريخ)</span>
                        </div>
                      </div>
                      <Switch
                        checked={formData.telegramNotify}
                        onCheckedChange={(v) => setFormData({ ...formData, telegramNotify: v })}
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-l from-accent/10 to-transparent border border-accent/20">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                          <RotateCcw className="w-5 h-5 text-accent" />
                        </div>
                        <div>
                          <span className="text-sm font-medium block">تكرار متباعد</span>
                          <span className="text-xs text-muted-foreground">0, 1, 3, 7, 14, 30 يوم (يتطلب تحديد التاريخ)</span>
                        </div>
                      </div>
                      <Switch
                        checked={formData.spacedRepetition}
                        onCheckedChange={(v) => setFormData({ ...formData, spacedRepetition: v })}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button onClick={handleSubmit} className="flex-1 neon-glow-subtle">
                      {editingTask ? 'حفظ التغييرات' : 'إضافة المهمة'}
                    </Button>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      إلغاء
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Tasks List */}
        {tasks.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Tag className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">لا توجد مهام بعد</h3>
            <p className="text-muted-foreground mb-4">ابدأ بإضافة مهمتك الأولى</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {sortedTasks.map((task, index) => (
              <div
                key={task.id}
                className={cn(
                  'glass-card p-5 card-hover animate-fade-in',
                  task.completed && 'opacity-60',
                  isTaskReviewDue(task) && 'border-2 border-accent/50'
                )}
                style={{
                  animationDelay: `${index * 50}ms`,
                  borderRightWidth: '4px',
                  borderRightColor: task.color,
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <button
                      onClick={() => toggleComplete(task.id)}
                      className={cn(
                        'w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 transition-all mt-1',
                        task.completed
                          ? 'bg-primary border-primary'
                          : 'border-muted-foreground hover:border-primary'
                      )}
                    >
                      {task.completed && <Check className="w-4 h-4 text-primary-foreground" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{task.icon}</span>
                        <h3 className={cn(
                          'font-semibold text-lg',
                          task.completed && 'line-through text-muted-foreground'
                        )}>
                          {task.title}
                        </h3>
                        {/* Review hint */}
                        {isTaskReviewDue(task) && (
                          <span className="px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-bold animate-pulse">
                            مراجعة {task.repetitionCount + 1}
                          </span>
                        )}
                      </div>
                      {task.details && (
                        <p className="text-sm text-muted-foreground mb-3">{task.details}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {task.category && (
                          <span
                            className="px-3 py-1.5 rounded-full font-medium"
                            style={{
                              backgroundColor: `${task.color}20`,
                              color: task.color,
                            }}
                          >
                            {task.category}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-muted/50">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDateDisplay(task.dueDate)}
                            {task.dueTime && ` - ${task.dueTime}`}
                          </span>
                        )}
                        {task.telegramNotify && !task.completed && (
                          <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 text-primary">
                            <Bell className="w-3.5 h-3.5" />
                            تنبيه
                          </span>
                        )}
                        {task.spacedRepetition && (
                          <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent/10 text-accent">
                            <RotateCcw className="w-3.5 h-3.5" />
                            تكرار #{task.repetitionCount + 1}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      {/* Hide telegram button for completed tasks */}
                      {task.telegramNotify && !task.completed && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => sendTelegramNotification(task, 'manual')}
                          className="rounded-xl"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(task)}
                        className="rounded-xl"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(task.id)}
                        className="rounded-xl text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default TasksPage;
