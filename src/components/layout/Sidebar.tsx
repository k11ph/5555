import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useUser } from '@/contexts/UserContext';
import {
  Home,
  ListTodo,
  BookOpen,
  Layers,
  ShoppingBag,
  Settings,
  Menu,
  X,
  Sparkles,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  badge?: string;
  isStore?: boolean;
}

const navItems: NavItem[] = [
  { icon: Home, label: 'الرئيسية', path: '/' },
  { icon: ListTodo, label: 'المهام', path: '/tasks' },
  { icon: BookOpen, label: 'غرف المذاكرة', path: '/study-rooms' },
  { icon: Layers, label: 'فلاش كارد', path: '/flashcards' },
];

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { user } = useUser();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showStoreBadge, setShowStoreBadge] = useState(true);

  // Auto collapse sidebar when on store page
  React.useEffect(() => {
    if (location.pathname.startsWith('/store')) {
      setIsCollapsed(true);
    }
  }, [location.pathname]);

  const isActive = (path: string) => location.pathname === path;

  const NavItemComponent: React.FC<{ item: NavItem; collapsed?: boolean }> = ({ item, collapsed }) => {
    const active = isActive(item.path);

    if (item.isStore) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to={item.path}
              onClick={() => {
                setIsMobileOpen(false);
                setShowStoreBadge(false);
              }}
              className={cn(
                'relative flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300',
                'bg-gradient-to-l from-primary/20 to-accent/20 border border-primary/30',
                'hover:from-primary/30 hover:to-accent/30 hover:border-primary/50',
                'group',
                active && 'from-primary/40 to-accent/40 border-primary/60 neon-glow-subtle'
              )}
            >
              <item.icon className={cn(
                'w-5 h-5 transition-colors',
                active ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
              )} />
              {!collapsed && (
                <span className={cn(
                  'font-medium transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'
                )}>
                  {item.label}
                </span>
              )}
              {showStoreBadge && item.badge && (
                <span className="store-badge">{item.badge}</span>
              )}
            </Link>
          </TooltipTrigger>
          <TooltipContent side="left" className="glass-card">
            <p>أدوات مذاكرة متقدمة</p>
          </TooltipContent>
        </Tooltip>
      );
    }

    return (
      <Link
        to={item.path}
        onClick={() => setIsMobileOpen(false)}
        className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300',
          'hover:bg-muted/50',
          active && 'bg-primary/10 text-primary neon-glow-subtle'
        )}
      >
        <item.icon className={cn(
          'w-5 h-5 transition-colors',
          active ? 'text-primary' : 'text-muted-foreground'
        )} />
        {!collapsed && (
          <span className={cn(
            'font-medium transition-colors',
            active ? 'text-foreground' : 'text-muted-foreground'
          )}>
            {item.label}
          </span>
        )}
      </Link>
    );
  };

  const SidebarContent = ({ collapsed = false }: { collapsed?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* User Profile */}
      <div className={cn(
        'p-4 border-b border-border/50',
        collapsed && 'p-2'
      )}>
        <div className={cn(
          'flex items-center gap-3',
          collapsed && 'justify-center'
        )}>
          <div className="relative">
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=default'}
              alt={user?.name || 'المستخدم'}
              className="w-12 h-12 rounded-full ring-2 ring-primary/50"
            />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{user?.name || 'المستخدم'}</h3>
              <p className="text-xs text-muted-foreground">مرحباً بك!</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => (
          <NavItemComponent key={item.path} item={item} collapsed={collapsed} />
        ))}

        {/* Separator */}
        <div className="my-4 border-t border-border/50" />

        {/* Store Item */}
        <NavItemComponent
          item={{
            icon: ShoppingBag,
            label: 'Krony Store',
            path: '/store',
            badge: isActive('/store') ? undefined : 'Pro Tools',
            isStore: true,
          }}
          collapsed={collapsed}
        />
      </nav>

      {/* Settings */}
      <div className="p-3 border-t border-border/50">
        <Link
          to="/settings"
          onClick={() => setIsMobileOpen(false)}
          className={cn(
            'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300',
            'hover:bg-muted/50',
            isActive('/settings') && 'bg-primary/10 text-primary'
          )}
        >
          <Settings className="w-5 h-5" />
          {!collapsed && <span className="font-medium">الإعدادات</span>}
        </Link>
      </div>

      {/* Collapse Button - Desktop only */}
      {!collapsed && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(true)}
          className="hidden lg:flex m-3 justify-end"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile Trigger */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="fixed top-4 right-4 z-50 lg:hidden glass-card"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72 p-0 sidebar-glass">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col h-screen sticky top-0 sidebar-glass transition-all duration-300',
          isCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {isCollapsed ? (
          <div className="flex flex-col h-full">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsCollapsed(false)}
              className="m-3 self-center"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <SidebarContent collapsed />
          </div>
        ) : (
          <SidebarContent />
        )}
      </aside>
    </>
  );
};

export default Sidebar;
