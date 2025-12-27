
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Edit2, Clock, Calendar, MoreVertical, LayoutGrid, LayoutList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

interface WhiteboardSession {
    id: string;
    title: string;
    createdAt: number;
    updatedAt: number;
    preview?: string;
}

const WhiteboardDashboard = () => {
    const navigate = useNavigate();
    const [sessions, setSessions] = useState<WhiteboardSession[]>([]);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [newTitle, setNewTitle] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    useEffect(() => {
        loadSessions();
    }, []);

    const loadSessions = () => {
        try {
            const saved = localStorage.getItem('krony-whiteboard-sessions');
            if (saved) {
                setSessions(JSON.parse(saved).sort((a: WhiteboardSession, b: WhiteboardSession) => b.updatedAt - a.updatedAt));
            }
        } catch (e) {
            console.error('Failed to load sessions', e);
        }
    };

    const createSession = () => {
        const id = Date.now().toString();
        const newSession: WhiteboardSession = {
            id,
            title: 'سبورة جديدة',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        // Initialize empty data for this session
        localStorage.setItem(`krony-whiteboard-${id}`, JSON.stringify({
            paths: [],
            shapes: [],
            stickyNotes: [],
            panOffset: { x: 0, y: 0 }
        }));

        const updatedSessions = [newSession, ...sessions];
        setSessions(updatedSessions);
        localStorage.setItem('krony-whiteboard-sessions', JSON.stringify(updatedSessions));

        // Navigate immediately
        navigate(`/whiteboard/${id}`);
    };

    const deleteSession = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const updatedSessions = sessions.filter(s => s.id !== id);
        setSessions(updatedSessions);
        localStorage.setItem('krony-whiteboard-sessions', JSON.stringify(updatedSessions));
        localStorage.removeItem(`krony-whiteboard-${id}`);
        toast.success('تم حذف السبورة');
    };

    const renameSession = (id: string, newTitle: string) => {
        const updatedSessions = sessions.map(s => s.id === id ? { ...s, title: newTitle } : s);
        setSessions(updatedSessions);
        localStorage.setItem('krony-whiteboard-sessions', JSON.stringify(updatedSessions));
        setEditingId(null);
    };

    return (
        <div className="min-h-screen bg-background p-6" dir="rtl">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <header className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 mb-2">
                            سجل السبورات
                        </h1>
                        <p className="text-muted-foreground">قم بإنشاء وإدارة ملاحظاتك ورسوماتك</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="bg-muted p-1 rounded-lg hidden sm:flex">
                            <Button
                                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('grid')}
                                className="rounded-md"
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </Button>
                            <Button
                                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => setViewMode('list')}
                                className="rounded-md"
                            >
                                <LayoutList className="w-4 h-4" />
                            </Button>
                        </div>

                        <Button onClick={createSession} className="bg-primary hover:bg-primary/90 rounded-xl px-6">
                            <Plus className="w-5 h-5 ml-2" />
                            سبورة جديدة
                        </Button>
                    </div>
                </header>

                {/* Grid/List View */}
                {sessions.length === 0 ? (
                    <div className="text-center py-20 text-muted-foreground border-2 border-dashed border-white/10 rounded-3xl">
                        <LayoutGrid className="w-16 h-16 mx-auto mb-4 opacity-20" />
                        <p className="text-xl">لا توجد سبورات بعد</p>
                        <p className="text-sm mt-2">ابدأ بإنشاء سبورة جديدة لتدوين أفكارك</p>
                    </div>
                ) : (
                    <div className={cn(
                        "grid gap-6 animate-in fade-in zoom-in duration-500",
                        viewMode === 'grid' ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"
                    )}>
                        {sessions.map((session) => (
                            <div
                                key={session.id}
                                onClick={() => navigate(`/whiteboard/${session.id}`)}
                                className={cn(
                                    "group relative bg-card/50 backdrop-blur-sm border border-white/5 hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/10 cursor-pointer overflow-hidden",
                                    viewMode === 'grid' ? "rounded-3xl aspect-[4/3] flex flex-col" : "rounded-2xl p-4 flex items-center justify-between"
                                )}
                            >
                                {/* Preview Area (Grid Only) */}
                                {viewMode === 'grid' && (
                                    <div className="flex-1 bg-gradient-to-br from-black/20 to-black/40 relative overflow-hidden">
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:20px_20px]" />
                                        {/* Placeholder for actual preview if implemented */}
                                        <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:opacity-20 transition-opacity">
                                            <Edit2 className="w-20 h-20" />
                                        </div>
                                    </div>
                                )}

                                {/* Footer Info */}
                                <div className={cn("p-4 space-y-1 relative z-10", viewMode === 'grid' ? "bg-card/80 backdrop-blur-xl border-t border-white/5" : "")}>
                                    <div className="flex items-start justify-between gap-3">
                                        {editingId === session.id ? (
                                            <Input
                                                autoFocus
                                                defaultValue={session.title}
                                                onBlur={(e) => renameSession(session.id, e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && renameSession(session.id, e.currentTarget.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                className="h-8 text-lg font-bold bg-transparent border-primary/50"
                                            />
                                        ) : (
                                            <h3 className="text-lg font-bold truncate text-foreground group-hover:text-primary transition-colors">
                                                {session.title}
                                            </h3>
                                        )}

                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="w-8 h-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <MoreVertical className="w-4 h-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-32">
                                                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setEditingId(session.id); }}>
                                                    <Edit2 className="w-4 h-4 ml-2" />
                                                    تغيير الاسم
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={(e) => deleteSession(session.id, e)} className="text-destructive focus:text-destructive">
                                                    <Trash2 className="w-4 h-4 ml-2" />
                                                    حذف
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>

                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded-full">
                                            <Clock className="w-3 h-3" />
                                            {formatDistanceToNow(session.updatedAt, { addSuffix: true, locale: ar })}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default WhiteboardDashboard;
