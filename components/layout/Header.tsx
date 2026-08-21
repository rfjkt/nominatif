'use client';

import { useState, useEffect } from 'react';
import { getSession } from '@/lib/auth/session';
import { MobileSidebarToggle } from './Sidebar';
import { User } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

export function Header({ title, subtitle, onMenuClick }: HeaderProps) {
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    const loadUser = async () => {
      const session = await getSession();
      if (session?.user?.name) {
        setUserName(session.user.name);
      }
    };
    loadUser();
  }, []);

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center gap-4">
      <MobileSidebarToggle onClick={onMenuClick} />

      <div className="flex-1 min-w-0">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white truncate">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </div>
          <span className="hidden sm:block font-medium capitalize">{userName}</span>
        </div>
      </div>
    </header>
  );
}
