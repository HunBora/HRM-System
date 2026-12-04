'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { notify } from '@/lib/notify';

interface SidebarProps {
  companyName: string;
  logoUrl?: string | null;
  t: any;
  role?: string;
  locale?: string;
}

interface SubMenuItem {
  href: string;
  labelKh: string;
  labelEn: string;
  labelZh?: string;
  icon: string;
  roles: string[];
  desc?: string;
  descEn?: string;
  descZh?: string;
}

export interface MenuGroup {
  id: string;
  titleKh: string;
  titleEn: string;
  titleZh?: string;
  icon: string;
  roles: string[];
  items: SubMenuItem[];
}

export type SidebarThemeId = 
  | 'dark' 
  | 'light' 
  | 'grey' 
  | 'green' 
  | 'indigo' 
  | 'ocean' 
  | 'oled' 
  | 'crimson';

export interface SidebarTheme {
  id: SidebarThemeId;
  nameKh: string;
  nameEn: string;
  icon: string;
  colorSwatch: string;
  bgColor: string;
  bgImage: string;
  textColor: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  cardHoverBg: string;
  itemHover: string;
  accent: string;
  borderRight: string;
  treeLine: string;
  pillBg: string;
  pillColor: string;
  activeBg: string;
  footerBg: string;
  isLight: boolean;
}

export const SIDEBAR_THEMES: Record<SidebarThemeId, SidebarTheme> = {
  dark: {
    id: 'dark',
    nameKh: 'Dark Glass',
    nameEn: 'Dark Glassmorphism',
    icon: '🌌',
    colorSwatch: 'linear-gradient(135deg, #101c36, #0c1426)',
    bgColor: '#0f172a',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(59, 130, 246, 0.24) 0%, transparent 65%), linear-gradient(180deg, #101c36 0%, #0c1426 100%)',
    textColor: '#f8fafc',
    textMuted: '#94a3b8',
    cardBg: 'rgba(26, 38, 65, 0.65)',
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    cardHoverBg: 'rgba(30, 48, 82, 0.8)',
    itemHover: 'rgba(255, 255, 255, 0.08)',
    accent: '#38bdf8',
    borderRight: 'rgba(255, 255, 255, 0.12)',
    treeLine: 'rgba(148, 163, 184, 0.25)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    pillColor: '#e2e8f0',
    activeBg: 'linear-gradient(90deg, rgba(37, 99, 235, 0.45) 0%, rgba(37, 99, 235, 0.18) 100%)',
    footerBg: 'rgba(0, 0, 0, 0.28)',
    isLight: false,
  },
  light: {
    id: 'light',
    nameKh: 'Lighting Frost',
    nameEn: 'Light Glassmorphism',
    icon: '💡',
    colorSwatch: 'linear-gradient(135deg, #ffffff, #e2e8f0)',
    bgColor: '#ffffff',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(99, 102, 241, 0.12) 0%, transparent 70%), linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)',
    textColor: '#0f172a',
    textMuted: '#475569',
    cardBg: 'rgba(255, 255, 255, 0.82)',
    cardBorder: 'rgba(203, 213, 225, 0.85)',
    cardHoverBg: 'rgba(255, 255, 255, 0.98)',
    itemHover: 'rgba(99, 102, 241, 0.1)',
    accent: '#4f46e5',
    borderRight: 'rgba(203, 213, 225, 0.85)',
    treeLine: 'rgba(148, 163, 184, 0.45)',
    pillBg: 'rgba(0, 0, 0, 0.07)',
    pillColor: '#334155',
    activeBg: 'linear-gradient(90deg, rgba(99, 102, 241, 0.2) 0%, rgba(99, 102, 241, 0.08) 100%)',
    footerBg: 'rgba(241, 245, 249, 0.95)',
    isLight: true,
  },
  grey: {
    id: 'grey',
    nameKh: 'Grey Slate',
    nameEn: 'Charcoal Grey Glass',
    icon: '🪨',
    colorSwatch: 'linear-gradient(135deg, #475569, #1e293b)',
    bgColor: '#1e293b',
    bgImage: 'radial-gradient(circle at 20% 10%, rgba(148, 163, 184, 0.22) 0%, transparent 65%), linear-gradient(180deg, #334155 0%, #1e293b 100%)',
    textColor: '#f8fafc',
    textMuted: '#94a3b8',
    cardBg: 'rgba(255, 255, 255, 0.06)',
    cardBorder: 'rgba(255, 255, 255, 0.12)',
    cardHoverBg: 'rgba(255, 255, 255, 0.1)',
    itemHover: 'rgba(255, 255, 255, 0.08)',
    accent: '#cbd5e1',
    borderRight: 'rgba(255, 255, 255, 0.12)',
    treeLine: 'rgba(148, 163, 184, 0.3)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    pillColor: '#e2e8f0',
    activeBg: 'linear-gradient(90deg, rgba(148, 163, 184, 0.35) 0%, rgba(148, 163, 184, 0.12) 100%)',
    footerBg: 'rgba(0, 0, 0, 0.25)',
    isLight: false,
  },
  green: {
    id: 'green',
    nameKh: 'Emerald Green',
    nameEn: 'Forest Emerald Glass',
    icon: '🌲',
    colorSwatch: 'linear-gradient(135deg, #065f46, #022c22)',
    bgColor: '#022c22',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(16, 185, 129, 0.32) 0%, transparent 65%), linear-gradient(180deg, #064e3b 0%, #022c22 100%)',
    textColor: '#f0fdf4',
    textMuted: '#a7f3d0',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardBorder: 'rgba(52, 211, 153, 0.22)',
    cardHoverBg: 'rgba(16, 185, 129, 0.18)',
    itemHover: 'rgba(52, 211, 153, 0.14)',
    accent: '#34d399',
    borderRight: 'rgba(52, 211, 153, 0.2)',
    treeLine: 'rgba(52, 211, 153, 0.3)',
    pillBg: 'rgba(52, 211, 153, 0.2)',
    pillColor: '#a7f3d0',
    activeBg: 'linear-gradient(90deg, rgba(16, 185, 129, 0.45) 0%, rgba(16, 185, 129, 0.15) 100%)',
    footerBg: 'rgba(2, 44, 34, 0.9)',
    isLight: false,
  },
  indigo: {
    id: 'indigo',
    nameKh: 'Royal Indigo',
    nameEn: 'Velvet Purple Glass',
    icon: '🔮',
    colorSwatch: 'linear-gradient(135deg, #4338ca, #1e1b4b)',
    bgColor: '#1e1b4b',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(168, 85, 247, 0.32) 0%, transparent 65%), linear-gradient(180deg, #312e81 0%, #17143f 100%)',
    textColor: '#faf5ff',
    textMuted: '#c4b5fd',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardBorder: 'rgba(192, 132, 252, 0.22)',
    cardHoverBg: 'rgba(168, 85, 247, 0.18)',
    itemHover: 'rgba(192, 132, 252, 0.14)',
    accent: '#c084fc',
    borderRight: 'rgba(192, 132, 252, 0.2)',
    treeLine: 'rgba(192, 132, 252, 0.3)',
    pillBg: 'rgba(192, 132, 252, 0.2)',
    pillColor: '#e9d5ff',
    activeBg: 'linear-gradient(90deg, rgba(168, 85, 247, 0.45) 0%, rgba(168, 85, 247, 0.15) 100%)',
    footerBg: 'rgba(23, 20, 63, 0.9)',
    isLight: false,
  },
  ocean: {
    id: 'ocean',
    nameKh: 'Ocean Sapphire',
    nameEn: 'Deep Ocean Blue Glass',
    icon: '🌊',
    colorSwatch: 'linear-gradient(135deg, #0369a1, #082f49)',
    bgColor: '#082f49',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(14, 165, 233, 0.32) 0%, transparent 65%), linear-gradient(180deg, #075985 0%, #082f49 100%)',
    textColor: '#f0f9ff',
    textMuted: '#bae6fd',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardBorder: 'rgba(56, 189, 248, 0.22)',
    cardHoverBg: 'rgba(14, 165, 233, 0.18)',
    itemHover: 'rgba(56, 189, 248, 0.14)',
    accent: '#38bdf8',
    borderRight: 'rgba(56, 189, 248, 0.2)',
    treeLine: 'rgba(56, 189, 248, 0.3)',
    pillBg: 'rgba(56, 189, 248, 0.2)',
    pillColor: '#bae6fd',
    activeBg: 'linear-gradient(90deg, rgba(14, 165, 233, 0.45) 0%, rgba(14, 165, 233, 0.15) 100%)',
    footerBg: 'rgba(8, 47, 73, 0.9)',
    isLight: false,
  },
  oled: {
    id: 'oled',
    nameKh: 'Obsidian OLED',
    nameEn: 'Midnight Pure Black',
    icon: '🖤',
    colorSwatch: 'linear-gradient(135deg, #18181b, #000000)',
    bgColor: '#000000',
    bgImage: 'radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.08) 0%, transparent 60%), linear-gradient(180deg, #09090b 0%, #000000 100%)',
    textColor: '#ffffff',
    textMuted: '#a1a1aa',
    cardBg: 'rgba(255, 255, 255, 0.04)',
    cardBorder: 'rgba(255, 255, 255, 0.1)',
    cardHoverBg: 'rgba(255, 255, 255, 0.1)',
    itemHover: 'rgba(255, 255, 255, 0.08)',
    accent: '#f4f4f5',
    borderRight: 'rgba(255, 255, 255, 0.14)',
    treeLine: 'rgba(255, 255, 255, 0.2)',
    pillBg: 'rgba(255, 255, 255, 0.12)',
    pillColor: '#f4f4f5',
    activeBg: 'linear-gradient(90deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.06) 100%)',
    footerBg: 'rgba(0, 0, 0, 0.95)',
    isLight: false,
  },
  crimson: {
    id: 'crimson',
    nameKh: 'Sunset Crimson',
    nameEn: 'Burgundy Crimson Glass',
    icon: '🍷',
    colorSwatch: 'linear-gradient(135deg, #881337, #1f020a)',
    bgColor: '#1f020a',
    bgImage: 'radial-gradient(circle at 15% 10%, rgba(244, 63, 94, 0.3) 0%, transparent 65%), linear-gradient(180deg, #4c0519 0%, #1f020a 100%)',
    textColor: '#fff1f2',
    textMuted: '#fecdd3',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    cardBorder: 'rgba(251, 113, 133, 0.22)',
    cardHoverBg: 'rgba(244, 63, 94, 0.18)',
    itemHover: 'rgba(251, 113, 133, 0.14)',
    accent: '#fb7185',
    borderRight: 'rgba(251, 113, 133, 0.2)',
    treeLine: 'rgba(251, 113, 133, 0.3)',
    pillBg: 'rgba(251, 113, 133, 0.2)',
    pillColor: '#fecdd3',
    activeBg: 'linear-gradient(90deg, rgba(244, 63, 94, 0.45) 0%, rgba(244, 63, 94, 0.15) 100%)',
    footerBg: 'rgba(31, 2, 10, 0.9)',
    isLight: false,
  },
};

export default function ResizableSidebar({ companyName, logoUrl, t, role = 'EMPLOYEE', locale = 'kh' }: SidebarProps) {
  const pathname = usePathname();
  const [currentLocale, setCurrentLocale] = useState<string>(locale);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (locale) setCurrentLocale(locale);
    const cookies = document.cookie.split(';');
    const localeCookie = cookies.find((c) => c.trim().startsWith('NEXT_LOCALE='));
    if (localeCookie) {
      const val = localeCookie.split('=')[1]?.trim();
      if (val) setCurrentLocale(val);
    }
  }, [locale]);

  const getGroupTitle = (group: { titleKh: string; titleEn: string; titleZh?: string }) => {
    if (currentLocale === 'en') return group.titleEn || group.titleKh;
    if (currentLocale === 'zh') return group.titleZh || group.titleEn || group.titleKh;
    return group.titleKh;
  };

  const getGroupSubtitle = (group: { titleKh: string; titleEn: string; titleZh?: string }) => {
    if (currentLocale === 'en') return group.titleKh;
    if (currentLocale === 'zh') return group.titleEn;
    return group.titleEn;
  };

  const getItemLabel = (item: { labelKh: string; labelEn: string; labelZh?: string }) => {
    if (currentLocale === 'en') return item.labelEn || item.labelKh;
    if (currentLocale === 'zh') return item.labelZh || item.labelEn || item.labelKh;
    return item.labelKh;
  };

  const getItemDesc = (item: { desc?: string; descEn?: string; descZh?: string }) => {
    if (currentLocale === 'en') return item.descEn || item.desc;
    if (currentLocale === 'zh') return item.descZh || item.descEn || item.desc;
    return item.desc;
  };

  const [width, setWidth] = useState<number>(275);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [sidebarTheme, setSidebarTheme] = useState<SidebarThemeId>('dark');
  const [isThemePickerOpen, setIsThemePickerOpen] = useState<boolean>(false);
  const [isThemeAccordionOpen, setIsThemeAccordionOpen] = useState<boolean>(false);
  const [isDockMagnify, setIsDockMagnify] = useState<boolean>(true);
  const [dockScale, setDockScale] = useState<number>(1.4);
  const sidebarRef = useRef<HTMLElement>(null);

  // Hover Pop-up Preview state
  interface HoverPopupInfo {
    icon: string;
    titleKh: string;
    titleEn: string;
    desc?: string;
    category?: string;
    top: number;
    left: number;
  }
  const [hoverPopup, setHoverPopup] = useState<HoverPopupInfo | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnterItem = (
    e: React.MouseEvent<HTMLElement>,
    info: { icon: string; titleKh: string; titleEn: string; desc?: string; category?: string }
  ) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    const top = rect.top + rect.height / 2;
    const left = rect.right + 12;

    hoverTimeoutRef.current = setTimeout(() => {
      setHoverPopup({
        ...info,
        top,
        left,
      });
    }, 110);
  };

  const handleMouseLeaveItem = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoverPopup(null);
  };

  // Load saved theme and dock magnification on client mount
  useEffect(() => {
    const handleThemeSync = () => {
      const saved = localStorage.getItem('sidebar_theme_v2') as SidebarThemeId;
      if (saved && SIDEBAR_THEMES[saved]) {
        setSidebarTheme(saved);
      }
      const savedDock = localStorage.getItem('sidebar_dock_magnification');
      if (savedDock !== null) {
        setIsDockMagnify(savedDock === 'true');
      }
      const savedScale = localStorage.getItem('sidebar_dock_scale');
      if (savedScale !== null) {
        const parsed = parseFloat(savedScale);
        if (!isNaN(parsed) && parsed >= 1.15 && parsed <= 1.85) {
          setDockScale(parsed);
        }
      }
    };
    handleThemeSync();
    window.addEventListener('storage', handleThemeSync);
    window.addEventListener('sidebar-theme-changed', handleThemeSync);
    window.addEventListener('sidebar-dock-changed', handleThemeSync);
    return () => {
      window.removeEventListener('storage', handleThemeSync);
      window.removeEventListener('sidebar-theme-changed', handleThemeSync);
      window.removeEventListener('sidebar-dock-changed', handleThemeSync);
    };
  }, []);

  const changeTheme = (newTheme: SidebarThemeId) => {
    setSidebarTheme(newTheme);
    localStorage.setItem('sidebar_theme_v2', newTheme);
    window.dispatchEvent(new Event('sidebar-theme-changed'));
  };

  const toggleDockMagnify = (val?: boolean) => {
    const nextVal = typeof val === 'boolean' ? val : !isDockMagnify;
    setIsDockMagnify(nextVal);
    localStorage.setItem('sidebar_dock_magnification', String(nextVal));
    window.dispatchEvent(new Event('sidebar-dock-changed'));
  };

  const changeDockScale = (newScale: number) => {
    const clamped = Math.max(1.15, Math.min(1.85, Number(newScale.toFixed(2))));
    setDockScale(clamped);
    localStorage.setItem('sidebar_dock_scale', String(clamped));
    window.dispatchEvent(new Event('sidebar-dock-changed'));
  };

  const currentTheme = SIDEBAR_THEMES[sidebarTheme] || SIDEBAR_THEMES.dark;

  // Accordion open/close state for collapsed/expanded folders
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    general: true,
    workforce: true,
    time: true,
    finance: true,
    operations: false,
    admin: false,
  });

  const [isBackupLoading, setIsBackupLoading] = useState<boolean>(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState<boolean>(false);
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [restoreStatus, setRestoreStatus] = useState<{ loading: boolean; message: string; success?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadBackup = async () => {
    try {
      setIsBackupLoading(true);
      const res = await fetch('/api/database/backup');
      if (!res.ok) throw new Error('Failed to generate backup');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hrm_full_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      notify.error('កំហុសក្នុងការ Backup', err.message);
    } finally {
      setIsBackupLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingRestoreFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmAndExecuteRestore = async () => {
    if (!pendingRestoreFile) return;
    const file = pendingRestoreFile;
    setPendingRestoreFile(null);

    try {
      setRestoreStatus({ loading: true, message: 'កំពុងអាន File និង Restore ចូល Database...' });
      const text = await file.text();
      const json = JSON.parse(text);

      const res = await fetch('/api/database/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Restore failed');
      }

      setRestoreStatus({
        loading: false,
        success: true,
        message: `ជោគជ័យ! បាន Restore បុគ្គលិក ${result.counts?.employees || 0} នាក់ និងទិន្នន័យពាក់ព័ន្ធទាំងអស់។`,
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setRestoreStatus({
        loading: false,
        success: false,
        message: 'Restore បរាជ័យ: ' + err.message,
      });
    }
  };

  useEffect(() => {
    const savedWidth = localStorage.getItem('hrm_sidebar_width');
    const savedCollapsed = localStorage.getItem('hrm_sidebar_collapsed');
    if (savedWidth) {
      const parsed = parseInt(savedWidth, 10);
      if (!isNaN(parsed) && parsed >= 180 && parsed <= 480) {
        setWidth(parsed);
      }
    }
    if (savedCollapsed === 'true') {
      setIsCollapsed(true);
    }
  }, []);

  const toggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    localStorage.setItem('hrm_sidebar_collapsed', String(nextState));
  };

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(180, Math.min(480, moveEvent.clientX));
      setWidth(newWidth);
      if (isCollapsed && newWidth > 200) {
        setIsCollapsed(false);
        localStorage.setItem('hrm_sidebar_collapsed', 'false');
      }
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      setIsResizing(false);
      const finalWidth = Math.max(180, Math.min(480, upEvent.clientX));
      localStorage.setItem('hrm_sidebar_width', String(finalWidth));
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // 6 Refined Enterprise Folders with Distinct Symbols & Color Accents
  interface MenuGroupWithAccent extends MenuGroup {
    badgeColor: string;
    bgGlow: string;
    itemCount?: number;
  }

  const menuGroups: MenuGroupWithAccent[] = [
    {
      id: 'general',
      titleKh: 'មជ្ឈមណ្ឌលទូទៅ',
      titleEn: 'General Hub',
      titleZh: '通用综合中心',
      icon: '🏢',
      badgeColor: '#3b82f6',
      bgGlow: 'rgba(59, 130, 246, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD', 'EMPLOYEE'],
      items: [
        {
          href: '/dashboard',
          icon: '📊',
          labelKh: 'ផ្ទាំងគ្រប់គ្រងមេ',
          labelEn: 'Main Dashboard',
          labelZh: '系统主仪表板',
          desc: 'ទិដ្ឋភាពទូទៅនៃប្រព័ន្ធ ស្ថិតិបុគ្គលិក និង KPI សរុប',
          descEn: 'System overview, employee statistics, and total KPIs',
          descZh: '系统总览、员工统计数据与综合KPI',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/my-portal',
          icon: '📱',
          labelKh: 'ផតថលស្វ័យសេវាបុគ្គលិក',
          labelEn: 'Employee Self-Service',
          labelZh: '员工自助门户',
          desc: 'ផ្ទាំងផ្ទាល់ខ្លួនបុគ្គលិក មើលវត្តមាន ស្នើសុំច្បាប់ និងបើកប្រាក់ខែ',
          descEn: 'Personal employee portal to check attendance, leave, and payslips',
          descZh: '员工个人门户，查看考勤、申请请假及工资单',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD', 'EMPLOYEE'],
        },
        {
          href: '/dashboard/announcements',
          icon: '📣',
          labelKh: 'សេចក្តីជូនដំណឹងក្រុមហ៊ុន',
          labelEn: 'Company News & Notices',
          labelZh: '公司通知与公告',
          desc: 'ផ្សព្វផ្សាយដំណឹង ព្រឹត្តិការណ៍ និងសេចក្តីប្រកាសផ្ទៃក្នុង',
          descEn: 'Company announcements, corporate events, and internal circulars',
          descZh: '发布公司新闻、活动公告与内部通知',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
      ],
    },
    {
      id: 'workforce',
      titleKh: 'គ្រប់គ្រងកម្លាំងពលកម្ម',
      titleEn: 'Workforce Hub',
      titleZh: '人力资源与员工管理',
      icon: '👥',
      badgeColor: '#6366f1',
      bgGlow: 'rgba(99, 102, 241, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR'],
      items: [
        {
          href: '/dashboard/employees',
          icon: '📋',
          labelKh: 'បញ្ជីបុគ្គលិកមេ',
          labelEn: 'Employee Directory',
          labelZh: '员工花名册',
          desc: 'គ្រប់គ្រងប្រវត្តិរូប កិច្ចសន្យា ប្រាក់ខែគោល និងព័ត៌មានលម្អិត',
          descEn: 'Manage employee profiles, contracts, base salary, and records',
          descZh: '管理员工档案、合同信息、基本工资及详细资料',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/contracts',
          icon: '📜',
          labelKh: 'កិច្ចសន្យាការងារ (៣ភាសា)',
          labelEn: 'Employment Contracts',
          labelZh: '劳动合同管理 (三语)',
          desc: 'បង្កើត ព្រីន និងទាញយកកិច្ចសន្យា ៣ភាសា (FDC, UDC, សាកល្បង, ជនបរទេស)',
          descEn: 'Generate, preview, edit and export trilingual contracts (FDC/UDC/Probation/Foreign)',
          descZh: '生成、预览、编辑及导出三语劳动合同（固定期、无固定期、试用期及外籍员工）',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/recruitment',
          icon: '📢',
          labelKh: 'ជ្រើសរើសបុគ្គលិក & ATS',
          labelEn: 'Recruitment & Candidates',
          labelZh: '招聘管理与ATS',
          desc: 'គ្រប់គ្រងការជ្រើសរើស ដំណើរការសម្ភាសន៍ និងបេក្ខជនការងារ',
          descEn: 'Recruitment pipeline, interview workflows, and candidate tracking',
          descZh: '招聘流程、面试安排与候选人简历跟踪',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/offboarding',
          icon: '🚪',
          labelKh: 'បញ្ចប់ការងារ & ទូទាត់',
          labelEn: 'Offboarding & Settlement',
          labelZh: '离职与交接结算',
          desc: 'ទូទាត់ប្រាក់ដំណាច់កិច្ចសន្យា FDC/UDC និងប្រគល់សម្ភារៈ',
          descEn: 'Severance payment settlement (FDC/UDC) and asset handover',
          descZh: '劳动合同终止结算(FDC/UDC)与资产归还交接',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/resignation',
          icon: '📝',
          labelKh: 'លាលែង & សម្ភាសន៍ចាកចេញ',
          labelEn: 'Resignation & Clearance',
          labelZh: '辞职与离职面谈',
          desc: 'ដំណើរការលាលែង ការសម្ភាសន៍ Exit Interview និងបញ្ជាក់ឯកសារ',
          descEn: 'Resignation workflow, exit interviews, and final clearance',
          descZh: '员工辞职流程、离职面谈与离职证明签发',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
      ],
    },
    {
      id: 'time',
      titleKh: 'វត្តមាន & កាលវិភាគ',
      titleEn: 'Time & Shifts',
      titleZh: '考勤排班与休假',
      icon: '⏱️',
      badgeColor: '#0284c7',
      bgGlow: 'rgba(2, 132, 199, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
      items: [
        {
          href: '/dashboard/attendance',
          icon: '📅',
          labelKh: 'តារាងវត្តមានប្រចាំខែ',
          labelEn: 'Attendance Timesheet',
          labelZh: '考勤打卡月报',
          desc: 'វត្តមានប្រចាំថ្ងៃ ម៉ោងធ្វើការ ចំនួនថ្ងៃធ្វើការ និងអវត្តមាន',
          descEn: 'Daily check-ins, work hours, total work days, and absences',
          descZh: '每日考勤记录、工作工时、出勤天数与缺勤统计',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/biometric',
          icon: '📲',
          labelKh: 'ម៉ាស៊ីនស្កេនមេដៃផ្ទាល់',
          labelEn: 'Biometric Terminals',
          labelZh: '生物指纹考勤机',
          desc: 'តភ្ជាប់ និង Sync ទិន្នន័យពីម៉ាស៊ីនស្កេនក្រយៅដៃ និងផ្ទៃមុខ',
          descEn: 'Connect and sync data from fingerprint and facial terminals',
          descZh: '连接与同步指纹及人脸识别考勤机设备数据',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN'],
        },
        {
          href: '/dashboard/roster',
          icon: '🗓️',
          labelKh: 'កាលវិភាគវេនការងារ',
          labelEn: 'Shift Rostering & Plans',
          labelZh: '排班计划与轮班',
          desc: 'រៀបចំវេនការងារវេនថ្ងៃ វេនយប់ និងបែងចែកវេនប្រចាំសប្តាហ៍',
          descEn: 'Manage day/night shifts, shift rotation, and weekly rosters',
          descZh: '安排白班夜班班次、轮班制度与每周排班计划',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/leave',
          icon: '🌴',
          labelKh: 'ច្បាប់ឈប់សម្រាក',
          labelEn: 'Leave Management',
          labelZh: '请假与休假管理',
          desc: 'ស្នើសុំ និងអនុម័តច្បាប់ប្រចាំឆ្នាំ ច្បាប់ឈឺ និងច្បាប់ពិសេស',
          descEn: 'Request and approve annual leave, sick leave, and special leave',
          descZh: '申请与审批年假、病假、事假及法定特别假期',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/overtime',
          icon: '⏰',
          labelKh: 'ស្នើសុំថែមម៉ោង (OT)',
          labelEn: 'Overtime Requests',
          labelZh: '加班申请与统计 (OT)',
          desc: 'ស្នើសុំ OT ម៉ោងធម្មតា ម៉ោងថ្ងៃអាទិត្យ និងម៉ោងយប់',
          descEn: 'Overtime requests: normal, Sunday, and night shift rates',
          descZh: '正常加班、周日公休日加班与夜间加班申请',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
      ],
    },
    {
      id: 'finance',
      titleKh: 'ប្រាក់បៀវត្សរ៍ & ហិរញ្ញវត្ថុ',
      titleEn: 'Payroll & Finance',
      titleZh: '薪酬核算与财务',
      icon: '💳',
      badgeColor: '#10b981',
      bgGlow: 'rgba(16, 185, 129, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
      items: [
        {
          href: '/dashboard/payroll',
          icon: '💰',
          labelKh: 'តារាងបើកប្រាក់ខែ',
          labelEn: 'Monthly Payroll Run',
          labelZh: '月度薪资发放表',
          desc: 'គណនាប្រាក់ខែស្វ័យប្រវត្តិតាមច្បាប់ការងារ ប្រាក់រៀល និងប័ណ្ណបើកប្រាក់ខែ',
          descEn: 'Automated labor law payroll calculations, KHR conversion, and payslips',
          descZh: '依据劳工法自动计算薪资、瑞尔货币折算及工资条生成',
          roles: ['ADMIN', 'PAYROLL_ADMIN'],
        },
        {
          href: '/dashboard/loans',
          icon: '💳',
          labelKh: 'ប្រាក់កម្ចីបុគ្គលិក',
          labelEn: 'Employee Loans',
          labelZh: '员工借款管理',
          desc: 'គ្រប់គ្រងកម្ចីបុគ្គលិកផ្លូវការ និងតារាងកាលវិភាគបង់រំលស់ប្រចាំខែ',
          descEn: 'Company staff loans and monthly repayment amortization schedules',
          descZh: '公司员工借款管理及月度还款分期计划表',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN'],
        },
        {
          href: '/dashboard/advance',
          icon: '💵',
          labelKh: 'ប្រាក់បុរេប្រទាន',
          labelEn: 'Salary Advances',
          labelZh: '工资预支申请',
          desc: 'បើកប្រាក់ខែមុនកាលកំណត់ និងកាត់ទូទាត់ក្នុងប្រាក់ខែបន្ទាប់',
          descEn: 'Early wage access advance requests and next-payroll deductions',
          descZh: '员工提前预支薪金申请及下月工资抵扣',
          roles: ['ADMIN', 'PAYROLL_ADMIN'],
        },
        {
          href: '/dashboard/expenses',
          icon: '💸',
          labelKh: 'ចំណាយ & ទូទាត់សំណង',
          labelEn: 'Expense Claims',
          labelZh: '费用报销申请',
          desc: 'ស្នើសុំទូទាត់វិក្កយបត្រ ចំណាយបេសកកម្ម និងប្រាក់ឧបត្ថម្ភ',
          descEn: 'Expense reimbursements, mission travel allowances, and receipts',
          descZh: '差旅报销、日常公用支出与发票报销审批',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/exports',
          icon: '📥',
          labelKh: 'នាំចេញរបាយការណ៍មេ (Excel)',
          labelEn: 'Master Excel Reports',
          labelZh: '主数据Excel报表导出',
          desc: 'នាំចេញរបាយការណ៍បុគ្គលិក វត្តមាន ប្រាក់ខែ និងផ្ទេរធនាគារ',
          descEn: 'Export staff, attendance, payroll, and bank transfer reports',
          descZh: '导出员工、考勤、薪资明细及银行转账汇总报表',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN'],
        },
      ],
    },
    {
      id: 'operations',
      titleKh: 'ការអភិវឌ្ឍន៍ & ប្រតិបត្តិការ',
      titleEn: 'Talent & Operations',
      titleZh: '人才发展与综合运营',
      icon: '🎯',
      badgeColor: '#f59e0b',
      bgGlow: 'rgba(245, 158, 11, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
      items: [
        {
          href: '/dashboard/performance',
          icon: '🎯',
          labelKh: 'វាយតម្លៃការងារ 360°',
          labelEn: 'Performance Appraisal',
          labelZh: '360°绩效考核',
          desc: 'វាយតម្លៃសមត្ថភាពបុគ្គលិកប្រចាំឆ្នាំ និងពិន្ទុការងារ 360 ដឺក្រេ',
          descEn: 'Annual performance appraisal, competencies, and 360-degree feedback',
          descZh: '年度员工能力评估与360度全方位绩效打分',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/kpi',
          icon: '📈',
          labelKh: 'ផែនការ KPI តាមផ្នែក',
          labelEn: 'Department KPIs',
          labelZh: '部门KPI目标管理',
          desc: 'តាមដានសន្ទស្សន៍សមិទ្ធកម្មការងារ KPI តាមនាយកដ្ឋាន',
          descEn: 'Track Key Performance Indicators by department and team',
          descZh: '各部门关键绩效指标KPI进度与目标达成跟踪',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/trainings',
          icon: '🎓',
          labelKh: 'វគ្គបណ្តុះបណ្តាល LMS',
          labelEn: 'Training & Courses',
          labelZh: '员工培训与课程(LMS)',
          desc: 'គ្រប់គ្រងវគ្គបណ្តុះបណ្តាល វគ្គសិក្សាផ្ទៃក្នុង និងចុះឈ្មោះ',
          descEn: 'Manage training modules, internal courses, and enrollment',
          descZh: '管理员工培训计划、内部课程与学员报名记录',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/disciplinary',
          icon: '⚖️',
          labelKh: 'វិធានការវិន័យ & ព្រមាន',
          labelEn: 'Disciplinary Actions',
          labelZh: '纪律处分与警告信',
          desc: 'កត់ត្រាលិខិតព្រមាន ការដាស់តឿន និងវិធានការវិន័យ',
          descEn: 'Warning letters, disciplinary records, and compliance tracking',
          descZh: '员工书面警告信、违纪处分与合规记录管理',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/suspensions',
          icon: '📋',
          labelKh: 'សំណើព្យួរការងារ (ក្រសួង)',
          labelEn: 'Work Suspension (MLVT)',
          labelZh: '停工待岗申请表(劳工部)',
          desc: 'ទម្រង់សុំព្យួរកិច្ចសន្យាការងារអនុលោមតាមក្រសួងការងារ Auto-Tick & Export',
          descEn: 'MLVT compliant factory work suspension request form with auto-tick & fit-page export',
          descZh: '符合劳工部规范的工厂停工申请表（自动勾选、自动填充及导出）',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/workbooks',
          icon: '🪪',
          labelKh: 'វិញ្ញាបនបត្រមុខរបរ (សៀវភៅការងារ)',
          labelEn: 'Employment Book Cert (MLVT)',
          labelZh: '劳工手册职业证明(劳工部)',
          desc: 'វិញ្ញាបនបត្រមុខរបរកម្មករនិយោជិតខ្មែរ Auto-Tick & Auto-Fill តាមឈ្មោះសម្រាប់ធ្វើសៀវភៅការងារ',
          descEn: 'Cambodian Employment Certificate for Employment Book & Worker Card with auto-tick & fit-page export',
          descZh: '柬埔寨劳工部劳工证与就业证明（按姓名自动勾选及导出）',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/certificates',
          icon: '📜',
          labelKh: 'លិខិតបញ្ជាក់ផ្លូវការ',
          labelEn: 'Official Certificates',
          labelZh: '在职与官方证明信',
          desc: 'ចេញលិខិតបញ្ជាក់ការងារ បញ្ជាក់ប្រាក់បៀវត្សរ៍ និងលិខិតផ្លូវការ',
          descEn: 'Employment verification letters, salary certificates, and testimonials',
          descZh: '开具在职证明、收入证明与官方人事公函',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/delegations',
          icon: '🤝',
          labelKh: 'លិខិតផ្ទេរសិទ្ធិ (DOA)',
          labelEn: 'Delegation of Authority',
          labelZh: '授权委托与工作交接',
          desc: 'លិខិតផ្ទេរសិទ្ធិពេលចេញបេសកកម្ម ឬទៅយូរថ្ងៃ អាចប្រគល់ជូន ១ ដល់ ៣ នាក់',
          descEn: 'Delegation of authority and handover forms for missions and leave',
          descZh: '出差外勤或休假授权交接书（支持1至3人）',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/appointments',
          icon: '📜',
          labelKh: 'លិខិតតែងតាំងតួនាទី',
          labelEn: 'Appointment / Promotion',
          labelZh: '委任书与职位晋升',
          desc: 'លិខិតតែងតាំង និងដំឡើងតំណែងបុគ្គលិក ៣ភាសា និងទម្រង់ស្តង់ដាររោងចក្រ',
          descEn: 'Official appointment and promotion letters for factory and corporate roles',
          descZh: '工厂与企业标准委任书、晋升任命书（三语格式）',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/documents',
          icon: '📁',
          labelKh: 'ឯកសារគោលការណ៍ក្រុមហ៊ុន',
          labelEn: 'Company Policies',
          labelZh: '公司规章与政策制度',
          desc: 'ផ្ទុក និងគ្រប់គ្រងឯកសារបទបញ្ជាផ្ទៃក្នុង និងគោលការណ៍ក្រុមហ៊ុន',
          descEn: 'Internal rules, standard operating procedures (SOP), and policy archive',
          descZh: '上传与查阅内部员工手册、企业规章制度及SOP文件',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/assets',
          icon: '💻',
          labelKh: 'សម្ភារៈ & ឧបករណ៍ក្រុមហ៊ុន',
          labelEn: 'Asset Inventory',
          labelZh: '公司固定资产清单',
          desc: 'គ្រប់គ្រងការប្រគល់-ទទួលកុំព្យូទ័រ សម្ភារៈ និងឧបករណ៍ការងារ',
          descEn: 'Company IT hardware, laptops, phones, and equipment distribution',
          descZh: '公司电脑设备、手机办公用品领用归还与资产盘点',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
        {
          href: '/dashboard/ehs',
          icon: '🏥',
          labelKh: 'សុខភាព & សុវត្ថិភាពការងារ',
          labelEn: 'EHS & Factory Clinic',
          labelZh: '职业健康与工厂医务室',
          desc: 'គ្លីនិករោងចក្រ បើកថ្នាំ គ្រោះថ្នាក់ការងារ សំណងប.ស.ស និងពិនិត្យសុខភាព (BFC/MoLVT)',
          descEn: 'Factory clinic, medical visits, medicine dispensing, accident logs, and NSSF claims',
          descZh: '厂区医务室诊疗、发药记录、工伤事故申报与年度体检管理',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'DEPT_HEAD'],
        },
        {
          href: '/dashboard/hr-audit',
          icon: '📋',
          labelKh: 'សវនកម្មធនធានមនុស្ស & ច្បាប់',
          labelEn: 'HR Audit & Compliance',
          labelZh: '人力资源审计与合规',
          desc: 'សៀវភៅណែនាំសវនកម្ម តារាងត្រួតពិនិត្យអនុលោមភាពច្បាប់ និងផែនការកែលម្អ CAP',
          descEn: 'HR audit handbook, compliance checklists, scoring matrix, and corrective action plans (CAP)',
          descZh: 'HR合规审计清单、劳动法规检查与整改行动计划(CAP)',
          roles: ['ADMIN', 'HR_MANAGER', 'HR'],
        },
      ],
    },
    {
      id: 'admin',
      titleKh: 'រដ្ឋបាល & សុវត្ថិភាព',
      titleEn: 'System Administration',
      titleZh: '系统管理与安全中心',
      icon: '🛡️',
      badgeColor: '#8b5cf6',
      bgGlow: 'rgba(139, 92, 246, 0.28)',
      roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
      items: [
        {
          href: '/dashboard/users',
          icon: '🔐',
          labelKh: 'គណនី & សិទ្ធិប្រើប្រាស់',
          labelEn: 'Users & Roles Matrix',
          labelZh: '用户与权限分配',
          desc: 'គ្រប់គ្រងគណនីអ្នកប្រើប្រាស់ និងកំណត់សិទ្ធិ Role & Permissions',
          descEn: 'Manage user accounts, roles, access levels, and permissions matrix',
          descZh: '系统账号管理、角色分配与权限矩阵设置',
          roles: ['ADMIN'],
        },
        {
          href: '/dashboard/audit',
          icon: '🛡️',
          labelKh: 'កំណត់ត្រាសកម្មភាពប្រព័ន្ធ',
          labelEn: 'System Activity Logs',
          labelZh: '系统操作与安全日志',
          desc: 'តាមដានសកម្មភាព Log របស់អ្នកប្រើប្រាស់ក្នុងប្រព័ន្ធទាំងអស់',
          descEn: 'Detailed user activity logs, login history, and security audit trails',
          descZh: '全量系统操作审计日志、登录历史与安全监控',
          roles: ['ADMIN'],
        },
        {
          href: '/dashboard/settings',
          icon: '⚙️',
          labelKh: 'ការកំណត់ & សៀវភៅណែនាំ SOP',
          labelEn: 'Settings & Workflow Manual',
          labelZh: '系统配置与工作手册SOP',
          desc: 'កំណត់ក្រុមហ៊ុន, ប្តូរប្រាក់, សៀវភៅណែនាំនីតិវិធី & រូបមន្តគណនា',
          descEn: 'Company settings, exchange rate, workflow manual, and payroll formulas',
          descZh: '配置公司信息、汇率、SOP作业流程指导书与薪酬计算公式',
          roles: ['ADMIN'],
        },
        {
          href: '/dashboard/about',
          icon: 'ℹ️',
          labelKh: 'អំពីប្រព័ន្ធ HRM & កំណែ',
          labelEn: 'About System & Version',
          labelZh: '关于HRM系统与版本',
          desc: 'ព័ត៌មានលម្អិតអំពីប្រព័ន្ធ HRM កំណែ Version និងអ្នកអភិវឌ្ឍន៍',
          descEn: 'HRM system specifications, release version, and developer credits',
          descZh: 'HRM系统详细规格、版本信息与开发者鸣谢',
          roles: ['ADMIN', 'HR_MANAGER', 'HR', 'PAYROLL_ADMIN', 'DEPT_HEAD'],
        },
      ],
    },
  ];

  const currentWidth = isCollapsed ? 74 : width;

  // Auto-expand group if current URL matches an item inside it
  useEffect(() => {
    menuGroups.forEach((group) => {
      if (group.items) {
        const hasActive = group.items.some(
          (item) => pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
        );
        if (hasActive) {
          setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
        }
      }
    });
  }, [pathname]);

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 999,
          }}
        />
      )}

      {/* Mobile Floating Menu Button (For Admin/HR/Managers only on general pages, hidden on My-Portal to avoid overlapping bottom dock) */}
      {role !== 'EMPLOYEE' && pathname !== '/dashboard/my-portal' && (
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="mobile-menu-trigger"
          style={{
            display: 'none',
            position: 'fixed',
            bottom: '22px',
            left: '16px',
            zIndex: 850,
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)',
            color: '#ffffff',
            boxShadow: '0 6px 18px rgba(79, 70, 229, 0.45)',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.3rem',
            cursor: 'pointer',
            border: '2px solid rgba(255, 255, 255, 0.8)',
          }}
          title="បើកមឺនុយ (Open Menu)"
          aria-label="Open Navigation Menu"
        >
          ☰
        </button>
      )}
      <style jsx>{`
        .sidebar-nav-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.12);
          border-radius: 4px;
        }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.28);
        }

        /* Dynamic Theme Folder Card Container */
        .folder-card {
          background: var(--sb-card-bg);
          border: 1px solid var(--sb-card-border);
          border-radius: 12px;
          overflow: hidden;
          transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
          backdrop-filter: blur(8px);
        }
        .folder-card:hover {
          background: var(--sb-card-hover-bg);
          border-color: var(--sb-accent);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
        }
        .folder-card.active-parent {
          background: var(--sb-card-hover-bg);
          border-color: var(--sb-accent);
          box-shadow: 0 6px 20px rgba(37, 99, 235, 0.18);
        }

        /* Folder Trigger Button */
        .folder-trigger {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 12px;
          background: transparent;
          border: none;
          color: var(--sb-text-color);
          cursor: pointer;
          font-weight: 700;
          font-size: 0.88rem;
          transition: all 0.2s ease;
          outline: none;
          user-select: none;
        }
        .folder-trigger:hover {
          background: var(--sb-item-hover);
          color: var(--sb-text-color);
        }

        /* Folder Icon Badge */
        .folder-icon-badge {
          width: 32px;
          height: 32px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.05rem;
          flex-shrink: 0;
          box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
          transition: transform 0.2s ease;
        }
        .folder-trigger:hover .folder-icon-badge {
          transform: scale(1.08);
        }

        /* Count Pill Tag */
        .count-pill {
          font-size: 0.68rem;
          font-weight: 800;
          padding: 2px 7px;
          border-radius: 10px;
          background: var(--sb-pill-bg);
          color: var(--sb-pill-color);
          border: 1px solid var(--sb-card-border);
          transition: all 0.15s ease;
        }
        .folder-card.active-parent .count-pill {
          background: var(--sb-accent);
          color: #ffffff;
          border-color: var(--sb-accent);
        }

        /* Smooth CSS Grid List-Down Animation */
        .folder-accordion {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.26s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .folder-accordion.open {
          grid-template-rows: 1fr;
        }
        .folder-accordion-inner {
          overflow: hidden;
        }
        .folder-accordion.open .folder-accordion-inner {
          overflow: visible;
        }

        /* Tree Guide Line & Sub Items */
        .sub-items-tree {
          position: relative;
          display: flex;
          flex-direction: column;
          padding: 6px 8px 8px 14px;
          margin-left: 14px;
          border-left: 2px solid var(--sb-tree-line);
          background: rgba(0, 0, 0, 0.08);
          overflow: visible;
        }
        .folder-card.active-parent .sub-items-tree {
          border-left-color: var(--sb-accent);
        }

        .sub-item-row {
          position: relative;
          margin-top: 3px;
        }

        /* Sub Item Link */
        .sub-item-link {
          padding: 7px 10px;
          font-size: 0.83rem;
          display: flex !important;
          flex-direction: row !important;
          align-items: center !important;
          flex-wrap: nowrap !important;
          gap: 9px;
          border-radius: 8px;
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, background 0.18s ease, color 0.18s ease;
          color: var(--sb-text-muted);
          text-decoration: none;
          white-space: nowrap !important;
          overflow: hidden;
          position: relative;
          transform-origin: left center;
          min-height: 36px;
        }
        .sub-item-emoji {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-shrink: 0 !important;
          width: 22px;
          font-size: 1.05rem;
          line-height: 1;
        }
        .sub-item-link:hover {
          color: var(--sb-text-color);
          background: var(--sb-item-hover);
        }
        .sub-item-link.active {
          color: #ffffff;
          background: var(--sb-active-bg);
          border-left: 3px solid var(--sb-accent);
          font-weight: 700;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.16);
        }

        /* Resize Handle */
        .resize-handle {
          position: absolute;
          top: 0;
          right: -3px;
          bottom: 0;
          width: 7px;
          cursor: col-resize;
          z-index: 50;
          transition: background-color 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .resize-handle:hover,
        .resize-handle.active {
          background-color: var(--sb-accent);
        }
        .resize-indicator {
          width: 3px;
          height: 36px;
          background-color: var(--sb-text-muted);
          border-radius: 2px;
          opacity: 0.5;
          transition: opacity 0.2s ease;
        }
        .resize-handle:hover .resize-indicator,
        .resize-handle.active .resize-indicator {
          opacity: 1;
        }

        @keyframes hoverPopIn {
          0% {
            opacity: 0;
            transform: translateY(-50%) translateX(-8px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(-50%) translateX(0) scale(1);
          }
        }

        /* ========================================================
           macOS DOCK MAGNIFICATION EFFECT FOR SIDEBAR OPTIONS
           ======================================================== */
        .dock-magnify-active .dock-option-btn {
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, background 0.2s ease !important;
          transform-origin: center center;
          position: relative;
        }

        /* Collapsed Mode: Hovered Item Magnification */
        .dock-magnify-active.is-collapsed-mode .dock-option-btn:hover {
          transform: scale(var(--dock-scale, 1.4)) translateX(4px) !important;
          z-index: 35 !important;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 0 16px var(--sb-accent) !important;
          filter: brightness(1.2);
        }

        /* Direct Neighbor Siblings in Collapsed Dock (macOS Wave) */
        .dock-magnify-active.is-collapsed-mode .dock-item-wrapper:has(+ .dock-item-wrapper:hover) .dock-option-btn,
        .dock-magnify-active.is-collapsed-mode .dock-item-wrapper:hover + .dock-item-wrapper .dock-option-btn {
          transform: scale(var(--dock-near-scale, 1.18)) translateX(2px) !important;
          z-index: 20 !important;
        }

        /* Secondary Neighbor Siblings in Collapsed Dock */
        .dock-magnify-active.is-collapsed-mode .dock-item-wrapper:has(+ .dock-item-wrapper + .dock-item-wrapper:hover) .dock-option-btn,
        .dock-magnify-active.is-collapsed-mode .dock-item-wrapper:hover + .dock-item-wrapper + .dock-item-wrapper .dock-option-btn {
          transform: scale(var(--dock-far-scale, 1.08)) translateX(1px) !important;
          z-index: 15 !important;
        }

        /* Collapsed Folder Header Icons Magnification */
        .dock-magnify-active.is-collapsed-mode .group-icon-wrapper:hover .group-icon-badge {
          transform: scale(calc(var(--dock-scale, 1.4) * 0.94)) translateX(3px) !important;
          z-index: 30 !important;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45) !important;
        }

        /* ========================================================
           FULL DOCK MAGNIFICATION (EXPANDED FOLDER SUB-ITEMS)
           ======================================================== */
        /* 1. Hovered Sub-Item Magnification */
        .dock-magnify-active .sub-item-row:hover .sub-item-link {
          transform: scale(calc(1 + (var(--dock-scale, 1.4) - 1) * 0.28)) translateX(8px) !important;
          background: var(--sb-item-hover) !important;
          color: #ffffff !important;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35), 0 0 16px var(--sb-accent) !important;
          z-index: 35 !important;
          border-left: 3px solid var(--sb-accent) !important;
        }
        .dock-magnify-active .sub-item-row:hover .sub-item-emoji {
          transform: scale(var(--dock-scale, 1.4)) rotate(4deg) !important;
          filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5)) !important;
        }
        .dock-magnify-active .sub-item-row:hover .kh-text {
          color: #ffffff !important;
          font-weight: 800 !important;
        }

        /* 2. Direct Sibling Neighbors (macOS wave inside folder) */
        .dock-magnify-active .sub-item-row:has(+ .sub-item-row:hover) .sub-item-link,
        .dock-magnify-active .sub-item-row:hover + .sub-item-row .sub-item-link {
          transform: scale(calc(1 + (var(--dock-scale, 1.4) - 1) * 0.13)) translateX(4px) !important;
          z-index: 25 !important;
        }
        .dock-magnify-active .sub-item-row:has(+ .sub-item-row:hover) .sub-item-emoji,
        .dock-magnify-active .sub-item-row:hover + .sub-item-row .sub-item-emoji {
          transform: scale(calc(1 + (var(--dock-scale, 1.4) - 1) * 0.55)) !important;
        }

        /* 3. Secondary Sibling Neighbors */
        .dock-magnify-active .sub-item-row:has(+ .sub-item-row + .sub-item-row:hover) .sub-item-link,
        .dock-magnify-active .sub-item-row:hover + .sub-item-row + .sub-item-row .sub-item-link {
          transform: scale(calc(1 + (var(--dock-scale, 1.4) - 1) * 0.05)) translateX(2px) !important;
          z-index: 18 !important;
        }

        /* ========================================================
           FULL DOCK MAGNIFICATION (FOLDER HEADER TRIGGERS)
           ======================================================== */
        .dock-magnify-active .folder-trigger {
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.18s ease !important;
          transform-origin: left center;
        }
        .dock-magnify-active .folder-card:hover .folder-trigger {
          transform: translateX(4px) !important;
        }
        .dock-magnify-active .folder-card:hover .folder-icon-badge {
          transform: scale(calc(var(--dock-scale, 1.4) * 0.88)) !important;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4), 0 0 12px var(--sb-accent) !important;
        }

        /* Toggle switch component styling */
        .dock-switch-track {
          width: 36px;
          height: 20px;
          background: rgba(255, 255, 255, 0.18);
          border-radius: 999px;
          padding: 2px;
          cursor: pointer;
          transition: all 0.25s ease;
          display: flex;
          align-items: center;
          position: relative;
        }
        .dock-switch-track.active {
          background: var(--sb-accent);
          box-shadow: 0 0 10px var(--sb-accent);
        }
        .dock-switch-thumb {
          width: 16px;
          height: 16px;
          background: #ffffff;
          border-radius: 50%;
          transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }
        .dock-switch-track.active .dock-switch-thumb {
          transform: translateX(16px);
        }

        /* Range Slider & Preset Buttons for Custom Scale */
        .dock-scale-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 5px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.16);
          outline: none;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .dock-scale-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: var(--sb-accent);
          box-shadow: 0 0 10px var(--sb-accent), 0 2px 6px rgba(0, 0, 0, 0.4);
          cursor: pointer;
          border: 2px solid #ffffff;
          transition: transform 0.15s ease;
        }
        .dock-scale-slider::-webkit-slider-thumb:hover {
          transform: scale(1.25);
        }
        .dock-preset-chip {
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 0.65rem;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.06);
          color: var(--sb-text-muted);
          transition: all 0.15s ease;
        }
        .dock-preset-chip:hover {
          background: rgba(255, 255, 255, 0.15);
          color: var(--sb-text-color);
        }
        
        @media (max-width: 1024px) {
          .sidebar-aside {
            position: fixed !important;
            top: 0 !important;
            bottom: 0 !important;
            left: 0 !important;
            z-index: 1000 !important;
            width: 285px !important;
            min-width: 285px !important;
            max-width: 82vw !important;
            transform: translateX(-100%) !important;
            transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1) !important;
          }
          .sidebar-aside.mobile-open {
            transform: translateX(0) !important;
            box-shadow: 10px 0 35px rgba(0, 0, 0, 0.5) !important;
          }
          .mobile-menu-trigger {
            display: flex !important;
          }
          .mobile-close-btn {
            display: flex !important;
          }
          .resize-handle {
            display: none !important;
          }
        }
  
        .dock-preset-chip.active {
          background: var(--sb-accent);
          color: #ffffff;
          border-color: var(--sb-accent);
          box-shadow: 0 0 8px var(--sb-accent);
        }
      `}</style>

      <aside
        className={`no-print sidebar-aside ${isMobileOpen ? 'mobile-open' : ''}`}
        ref={sidebarRef}
        style={{
          width: `${currentWidth}px`,
          minWidth: `${currentWidth}px`,
          maxWidth: `${currentWidth}px`,
          backgroundColor: currentTheme.bgColor,
          backgroundImage: currentTheme.bgImage,
          color: currentTheme.textColor,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: currentTheme.isLight
            ? '4px 0 20px rgba(0,0,0,0.06)'
            : '4px 0 25px rgba(0,0,0,0.45)',
          zIndex: 40,
          position: 'relative',
          transition: isResizing ? 'none' : 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), background 0.3s ease, color 0.3s ease',
          userSelect: isResizing ? 'none' : 'auto',
          borderRight: `1px solid ${currentTheme.borderRight}`,
          ['--sb-bg-color' as any]: currentTheme.bgColor,
          ['--sb-text-color' as any]: currentTheme.textColor,
          ['--sb-text-muted' as any]: currentTheme.textMuted,
          ['--sb-card-bg' as any]: currentTheme.cardBg,
          ['--sb-card-border' as any]: currentTheme.cardBorder,
          ['--sb-card-hover-bg' as any]: currentTheme.cardHoverBg,
          ['--sb-item-hover' as any]: currentTheme.itemHover,
          ['--sb-accent' as any]: currentTheme.accent,
          ['--sb-tree-line' as any]: currentTheme.treeLine,
          ['--sb-pill-bg' as any]: currentTheme.pillBg,
          ['--sb-pill-color' as any]: currentTheme.pillColor,
          ['--sb-active-bg' as any]: currentTheme.activeBg,
          ['--sb-footer-bg' as any]: currentTheme.footerBg,
          ['--dock-scale' as any]: `${dockScale}`,
          ['--dock-near-scale' as any]: `${(1 + (dockScale - 1) * 0.45).toFixed(3)}`,
          ['--dock-far-scale' as any]: `${(1 + (dockScale - 1) * 0.2).toFixed(3)}`,
        }}
      >
        {/* Header / Logo Area */}
        <div
          style={{
            padding: isCollapsed ? '16px 6px' : '16px 14px',
            borderBottom: `1px solid ${currentTheme.borderRight}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'space-between',
            gap: '8px',
            background: currentTheme.isLight
              ? 'linear-gradient(180deg, rgba(0,0,0,0.02) 0%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 100%)',
            minHeight: '68px',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
            {logoUrl ? (
              <div style={{ position: 'relative', width: '32px', height: '32px', flexShrink: 0 }}>
                <Image src={logoUrl} alt="Logo" fill style={{ objectFit: 'contain' }} />
              </div>
            ) : (
              <span className="kh-text" style={{ color: currentTheme.accent, fontWeight: 'bold', fontSize: '1.2rem', flexShrink: 0 }}>
                {isCollapsed ? 'HR' : (t.sidebar.system || 'HRM System')}
              </span>
            )}
            {!isCollapsed && (
              <span style={{ fontSize: '0.9rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: currentTheme.textColor }}>
                {companyName}
              </span>
            )}
          </div>

          {/* Action Buttons: Theme Picker & Collapse Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setIsThemePickerOpen(!isThemePickerOpen)}
              title={`ប្តូរពណ៌ Sidebar (${currentTheme.nameKh})`}
              style={{
                background: isThemePickerOpen ? currentTheme.accent : currentTheme.cardBg,
                color: isThemePickerOpen ? '#ffffff' : currentTheme.textColor,
                border: `1px solid ${currentTheme.cardBorder}`,
                borderRadius: '6px',
                width: '26px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '0.85rem',
                transition: 'all 0.18s ease',
              }}
            >
              🎨
            </button>

            <button
              onClick={toggleCollapse}
              title={isCollapsed ? 'ពង្រីក (Expand)' : 'បង្រួម (Collapse)'}
              style={{
                background: currentTheme.cardBg,
                color: currentTheme.textMuted,
                border: `1px solid ${currentTheme.cardBorder}`,
                borderRadius: '6px',
                width: '26px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                fontSize: '0.8rem',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = currentTheme.textColor)}
              onMouseOut={(e) => (e.currentTarget.style.color = currentTheme.textMuted)}
            >
              {isCollapsed ? '»' : '«'}
            </button>
          </div>
        </div>

        {/* Quick Theme Dropdown Popover */}
        {isThemePickerOpen && (
          <div
            style={{
              position: 'absolute',
              top: '56px',
              left: isCollapsed ? '52px' : '8px',
              right: isCollapsed ? 'auto' : '8px',
              width: isCollapsed ? '250px' : 'auto',
              backgroundColor: currentTheme.bgColor,
              backgroundImage: currentTheme.bgImage,
              border: `1px solid ${currentTheme.borderRight}`,
              borderRadius: '10px',
              padding: '8px 10px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
              zIndex: 100,
              backdropFilter: 'blur(20px)',
              animation: 'fadeIn 0.18s ease-out',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span className="kh-text" style={{ fontSize: '0.74rem', fontWeight: 700, color: currentTheme.textColor }}>
                🎨 ជ្រើសរើសស្បែក Sidebar
              </span>
              <button
                type="button"
                onClick={() => setIsThemePickerOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: currentTheme.textMuted,
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  padding: '2px',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
              {Object.values(SIDEBAR_THEMES).map((th) => {
                const isActive = th.id === sidebarTheme;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      changeTheme(th.id);
                      setIsThemePickerOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 6px',
                      borderRadius: '6px',
                      border: isActive ? `2px solid ${th.accent}` : `1px solid ${currentTheme.cardBorder}`,
                      background: th.colorSwatch,
                      color: th.textColor,
                      cursor: 'pointer',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? `0 0 8px ${th.accent}77` : 'none',
                    }}
                  >
                    <span style={{ fontSize: '0.82rem' }}>{th.icon}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {th.nameKh}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* DOCK MAGNIFICATION TOGGLE SWITCH (macOS Dock Magnification Option) */}
            <div
              style={{
                marginTop: '6px',
                paddingTop: '6px',
                borderTop: `1px solid ${currentTheme.cardBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <span style={{ fontSize: '0.82rem' }}>🔍</span>
                <div style={{ overflow: 'hidden' }}>
                  <div
                    className="kh-text"
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: currentTheme.textColor,
                      whiteSpace: 'nowrap',
                      lineHeight: 1.1,
                    }}
                  >
                    Dock Magnification
                  </div>
                  <div
                    className="kh-text"
                    style={{
                      fontSize: '0.58rem',
                      color: currentTheme.textMuted,
                      whiteSpace: 'nowrap',
                      lineHeight: 1.1,
                    }}
                  >
                    ពង្រីក Option បែប macOS
                  </div>
                </div>
              </div>

              <div
                className={`dock-switch-track ${isDockMagnify ? 'active' : ''}`}
                onClick={() => toggleDockMagnify()}
                title={isDockMagnify ? 'ចុចដើម្បីបិទ Dock Magnification' : 'ចុចដើម្បីបើក Dock Magnification'}
                style={{ flexShrink: 0, transform: 'scale(0.85)', transformOrigin: 'right center' }}
              >
                <div className="dock-switch-thumb" />
              </div>
            </div>

            {/* DOCK SCALE CONTROLLER (Slider + Presets) */}
            {isDockMagnify && (
              <div
                style={{
                  marginTop: '6px',
                  backgroundColor: currentTheme.isLight
                    ? 'rgba(0, 0, 0, 0.04)'
                    : 'rgba(255, 255, 255, 0.05)',
                  border: `1px solid ${currentTheme.cardBorder}`,
                  borderRadius: '8px',
                  padding: '6px 8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="kh-text" style={{ fontSize: '0.64rem', fontWeight: 700, color: currentTheme.textColor }}>
                    ទំហំពង្រីក (Scale)
                  </span>
                  <span
                    style={{
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      color: currentTheme.accent,
                      background: currentTheme.itemHover,
                      padding: '0 4px',
                      borderRadius: '4px',
                      border: `1px solid ${currentTheme.cardBorder}`,
                    }}
                  >
                    {dockScale.toFixed(2)}x
                  </span>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min="1.15"
                  max="1.85"
                  step="0.05"
                  value={dockScale}
                  onChange={(e) => changeDockScale(parseFloat(e.target.value))}
                  className="dock-scale-slider"
                  style={{ height: '4px' }}
                  title={`ទំហំពង្រីកបច្ចុប្បន្ន៖ ${dockScale.toFixed(2)}x`}
                />

                {/* Quick Presets */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '3px', marginTop: '1px' }}>
                  {[
                    { label: 'ស្រាល', val: 1.2 },
                    { label: 'លំនាំដើម', val: 1.4 },
                    { label: 'មធ្យម', val: 1.6 },
                    { label: 'ធំ', val: 1.8 },
                  ].map((p) => {
                    const isActive = Math.abs(dockScale - p.val) < 0.04;
                    return (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => changeDockScale(p.val)}
                        className={`dock-preset-chip ${isActive ? 'active' : ''}`}
                        title={`${p.label} (${p.val}x)`}
                        style={{ textAlign: 'center', whiteSpace: 'nowrap', padding: '2px 4px', fontSize: '0.62rem', borderRadius: '4px' }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation Menu (Scrollable Accordion Folders) */}
        <nav
          className={`sidebar-nav-scroll ${isDockMagnify ? 'dock-magnify-active' : ''} ${isCollapsed ? 'is-collapsed-mode' : ''}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: isCollapsed ? '12px 6px' : '14px 10px',
            gap: isCollapsed ? '8px' : '8px',
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
          }}
        >
          {menuGroups.map((group) => {
            // Check roles
            if (!group.roles.includes(role)) return null;

            const visibleItems = (group.items || []).filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) return null;

            const isGroupOpen = Boolean(openGroups[group.id]);
            const hasActiveChild = visibleItems.some(
              (item) => pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
            );

            // Collapsed icon-only mode with stylish tooltip & Dock Magnification
            if (isCollapsed) {
              return (
                <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div
                    className="dock-item-wrapper group-icon-wrapper"
                    onMouseEnter={(e) =>
                      handleMouseEnterItem(e, {
                        icon: group.icon,
                        titleKh: getGroupTitle(group),
                        titleEn: getGroupSubtitle(group),
                        desc: currentLocale === 'en'
                          ? `${visibleItems.length} modules: ${visibleItems.map((i) => getItemLabel(i)).join(', ')}`
                          : currentLocale === 'zh'
                          ? `${visibleItems.length}个子模块：${visibleItems.map((i) => getItemLabel(i)).join('、')}`
                          : `${visibleItems.length} មុខងាររង៖ ${visibleItems.map((i) => i.labelKh).join(', ')}`,
                        category: currentLocale === 'en' ? 'Category' : (currentLocale === 'zh' ? '主分类' : 'ក្រុមធំ'),
                      })
                    }
                    onMouseLeave={handleMouseLeaveItem}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px 0',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      className="group-icon-badge"
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.95rem',
                        background: group.bgGlow,
                        border: `1px solid ${group.badgeColor}40`,
                        transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)',
                      }}
                    >
                      {group.icon}
                    </span>
                  </div>
                  {visibleItems.map((item) => {
                    const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                    return (
                      <div key={item.href} className="dock-item-wrapper" style={{ display: 'flex', justifyContent: 'center' }}>
                        <Link
                          href={item.href}
                          className={`dock-option-btn ${isActive ? 'active' : ''}`}
                          onMouseEnter={(e) =>
                            handleMouseEnterItem(e, {
                              icon: item.icon,
                              titleKh: getItemLabel(item),
                              titleEn: currentLocale === 'kh' ? item.labelEn : (currentLocale === 'en' ? item.labelKh : item.labelEn),
                              desc: getItemDesc(item),
                              category: getGroupTitle(group),
                            })
                          }
                          onMouseLeave={handleMouseLeaveItem}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            textDecoration: 'none',
                            color: isActive ? '#60a5fa' : '#94a3b8',
                            background: isActive ? 'rgba(59, 130, 246, 0.25)' : currentTheme.cardBg,
                            border: isActive ? '1px solid rgba(59, 130, 246, 0.4)' : `1px solid ${currentTheme.cardBorder}`,
                            fontSize: '1.15rem',
                          }}
                        >
                          <span className="dock-icon">{item.icon}</span>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              );
            }

            // Expanded Mode: Real Foldable Accordion Card Group with Smooth List-Down
            return (
              <div
                key={group.id}
                className={`folder-card ${hasActiveChild ? 'active-parent' : ''}`}
              >
                {/* Accordion Trigger Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="folder-trigger"
                  aria-expanded={isGroupOpen}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* Stylish Symbol Badge */}
                    <span
                      className="folder-icon-badge"
                      style={{
                        background: group.bgGlow,
                        border: `1px solid ${group.badgeColor}40`,
                        color: '#ffffff',
                      }}
                    >
                      {group.icon}
                    </span>

                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.25 }}>
                      <span className="kh-text" style={{ fontSize: '0.85rem', fontWeight: 700, color: hasActiveChild ? '#ffffff' : '#f8fafc' }}>
                        {getGroupTitle(group)}
                      </span>
                      <span style={{ fontSize: '0.66rem', color: hasActiveChild ? '#93c5fd' : '#94a3b8', fontWeight: 600 }}>
                        {getGroupSubtitle(group)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {/* Item Count Pill */}
                    <span className="count-pill">
                      {visibleItems.length}
                    </span>

                    {/* Smooth Rotating Arrow Symbol */}
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: hasActiveChild ? '#60a5fa' : '#94a3b8',
                        transform: isGroupOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                        transition: 'transform 0.24s cubic-bezier(0.4, 0, 0.2, 1)',
                        display: 'inline-block',
                      }}
                    >
                      ❯
                    </span>
                  </div>
                </button>

                {/* Smooth Animated List-Down Body */}
                <div className={`folder-accordion ${isGroupOpen ? 'open' : ''}`}>
                  <div className="folder-accordion-inner">
                    <div className="sub-items-tree">
                      {visibleItems.map((item) => {
                        const isActive =
                          pathname === item.href ||
                          (item.href !== '/dashboard' && pathname.startsWith(item.href));

                        return (
                          <div key={item.href} className="sub-item-row">
                            <Link
                              href={item.href}
                              className={`sub-item-link ${isActive ? 'active' : ''}`}
                              title={`${getItemLabel(item)}`}
                              onMouseEnter={(e) =>
                                handleMouseEnterItem(e, {
                                  icon: item.icon,
                                  titleKh: getItemLabel(item),
                                  titleEn: currentLocale === 'kh' ? item.labelEn : (currentLocale === 'en' ? item.labelKh : item.labelEn),
                                  desc: getItemDesc(item),
                                  category: getGroupTitle(group),
                                })
                              }
                              onMouseLeave={handleMouseLeaveItem}
                            >
                              <span className="sub-item-emoji">{item.icon}</span>
                              <span
                                className="kh-text sub-item-text-kh"
                                style={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  fontSize: '0.84rem',
                                  color: isActive ? '#ffffff' : '#f1f5f9',
                                  fontWeight: isActive ? 700 : 500,
                                  transition: 'all 0.18s ease',
                                  flex: 1,
                                }}
                              >
                                {getItemLabel(item)}
                              </span>
                            </Link>

                            {/* Collapsible Folder-Style Theme Item under System & Bot Settings */}
                            {group.id === 'admin' && item.href === '/dashboard/settings' && !isCollapsed && (
                              <div style={{ margin: '2px 0 4px 0' }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setIsThemeAccordionOpen(!isThemeAccordionOpen);
                                  }}
                                  onMouseEnter={(e) =>
                                    handleMouseEnterItem(e, {
                                      icon: '🎨',
                                      titleKh: currentLocale === 'en' ? 'Sidebar Theme' : (currentLocale === 'zh' ? '侧边栏主题颜色' : 'ស្បែកពណ៌ Sidebar'),
                                      titleEn: currentLocale === 'en' ? 'Appearance' : (currentLocale === 'zh' ? '主题风格' : 'Sidebar Theme & Color'),
                                      desc: currentLocale === 'en'
                                        ? `Active theme: ${currentTheme.nameEn}. Click to expand and choose from 8 Glassmorphism styles.`
                                        : currentLocale === 'zh'
                                        ? `当前主题：${currentTheme.nameEn}。点击展开并从8种毛玻璃主题中自由选择。`
                                        : `ស្បែកបច្ចុប្បន្ន៖ ${currentTheme.nameKh} (${currentTheme.nameEn})។ ចុចដើម្បីពន្លាតជ្រើសរើសស្បែកពណ៌ Glassmorphism ទាំង ៨ ជម្រើស។`,
                                      category: currentLocale === 'en' ? 'Appearance' : (currentLocale === 'zh' ? '外观设计' : 'ការរចនា'),
                                    })
                                  }
                                  onMouseLeave={handleMouseLeaveItem}
                                  className={`sub-item-link ${isThemeAccordionOpen ? 'active' : ''}`}
                                  style={{
                                    width: '100%',
                                    border: 'none',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '6px 8px 6px 10px',
                                    borderRadius: '8px',
                                    background: isThemeAccordionOpen ? currentTheme.itemHover : 'transparent',
                                    transition: 'all 0.18s ease',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                                    <span className="sub-item-emoji">🎨</span>
                                    <span
                                      className="kh-text"
                                      style={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontSize: '0.84rem',
                                        color: isThemeAccordionOpen ? '#ffffff' : '#f1f5f9',
                                        fontWeight: isThemeAccordionOpen ? 700 : 500,
                                      }}
                                    >
                                      {currentLocale === 'en' ? 'Sidebar Theme' : (currentLocale === 'zh' ? '侧边栏主题' : 'ស្បែកពណ៌ Sidebar')}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <span
                                      style={{
                                        fontSize: '0.62rem',
                                        color: currentTheme.accent,
                                        fontWeight: 700,
                                        backgroundColor: currentTheme.itemHover,
                                        padding: '2px 6px',
                                        borderRadius: '5px',
                                        border: `1px solid ${currentTheme.cardBorder}`,
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {currentLocale === 'en' ? currentTheme.nameEn.split(' ')[0] : currentTheme.nameKh.split(' ')[0]}
                                    </span>
                                    <svg
                                      width="12"
                                      height="12"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      style={{
                                        color: isThemeAccordionOpen ? currentTheme.accent : '#94a3b8',
                                        transform: isThemeAccordionOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.22s ease',
                                        flexShrink: 0,
                                      }}
                                    >
                                      <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                  </div>
                                </button>

                                {/* Smooth Animated List-down Swatches (Only when clicked) */}
                                {isThemeAccordionOpen && (
                                  <div
                                    style={{
                                      margin: '4px 2px 6px 14px',
                                      backgroundColor: currentTheme.cardBg,
                                      border: `1px solid ${currentTheme.cardBorder}`,
                                      borderRadius: '10px',
                                      padding: '8px 8px',
                                      boxShadow: '0 3px 10px rgba(0, 0, 0, 0.15)',
                                      backdropFilter: 'blur(8px)',
                                    }}
                                  >
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                                      {Object.values(SIDEBAR_THEMES).map((th) => {
                                        const isSelected = th.id === sidebarTheme;
                                        return (
                                          <button
                                            key={th.id}
                                            type="button"
                                            onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              changeTheme(th.id);
                                            }}
                                            title={`${th.nameKh} (${th.nameEn})`}
                                            style={{
                                              display: 'flex',
                                              flexDirection: 'column',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              gap: '1px',
                                              padding: '4px 2px',
                                              borderRadius: '6px',
                                              border: isSelected ? `2px solid ${th.accent}` : `1px solid ${currentTheme.cardBorder}`,
                                              background: th.colorSwatch,
                                              cursor: 'pointer',
                                              boxShadow: isSelected ? `0 0 8px ${th.accent}88` : 'none',
                                              transition: 'all 0.15s ease',
                                              transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                                              outline: 'none',
                                            }}
                                          >
                                            <span style={{ fontSize: '0.78rem', lineHeight: 1 }}>{th.icon}</span>
                                            <span
                                              style={{
                                                fontSize: '0.52rem',
                                                fontWeight: 700,
                                                color: th.textColor,
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                maxWidth: '44px',
                                                lineHeight: 1.1,
                                                marginTop: '2px',
                                              }}
                                            >
                                              {th.nameKh.split(' ')[0]}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {/* Dock Magnification Switch within Admin Settings */}
                                    <div
                                      style={{
                                        marginTop: '8px',
                                        paddingTop: '6px',
                                        borderTop: `1px solid ${currentTheme.cardBorder}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '6px',
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ fontSize: '0.85rem' }}>🔍</span>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                          <span className="kh-text" style={{ fontSize: '0.68rem', fontWeight: 700, color: currentTheme.textColor }}>
                                            Dock Magnification
                                          </span>
                                          <span className="kh-text" style={{ fontSize: '0.58rem', color: currentTheme.textMuted }}>
                                            ពង្រីកគ្រាប់ Option បែប macOS
                                          </span>
                                        </div>
                                      </div>
                                      <div
                                        className={`dock-switch-track ${isDockMagnify ? 'active' : ''}`}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          toggleDockMagnify();
                                        }}
                                        title={isDockMagnify ? 'បិទ Dock Magnification' : 'បើក Dock Magnification'}
                                      >
                                        <div className="dock-switch-thumb" />
                                      </div>
                                    </div>

                                    {/* Dock Scale Slider & Presets within Admin Settings */}
                                    {isDockMagnify && (
                                      <div
                                        style={{
                                          marginTop: '6px',
                                          backgroundColor: currentTheme.isLight
                                            ? 'rgba(0, 0, 0, 0.04)'
                                            : 'rgba(255, 255, 255, 0.04)',
                                          border: `1px solid ${currentTheme.cardBorder}`,
                                          borderRadius: '8px',
                                          padding: '7px 8px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '5px',
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                          <span className="kh-text" style={{ fontSize: '0.64rem', fontWeight: 700, color: currentTheme.textColor }}>
                                            ទំហំពង្រីក (Scale)
                                          </span>
                                          <span
                                            style={{
                                              fontSize: '0.64rem',
                                              fontWeight: 800,
                                              color: currentTheme.accent,
                                              background: currentTheme.itemHover,
                                              padding: '1px 5px',
                                              borderRadius: '4px',
                                              border: `1px solid ${currentTheme.cardBorder}`,
                                            }}
                                          >
                                            {dockScale.toFixed(2)}x
                                          </span>
                                        </div>

                                        <input
                                          type="range"
                                          min="1.15"
                                          max="1.85"
                                          step="0.05"
                                          value={dockScale}
                                          onChange={(e) => {
                                            e.stopPropagation();
                                            changeDockScale(parseFloat(e.target.value));
                                          }}
                                          className="dock-scale-slider"
                                          title={`ទំហំពង្រីក៖ ${dockScale.toFixed(2)}x`}
                                        />

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '3px', marginTop: '1px' }}>
                                          {[
                                            { label: 'ស្រាល', val: 1.2 },
                                            { label: 'ធម្មតា', val: 1.4 },
                                            { label: 'មធ្យម', val: 1.6 },
                                            { label: 'ធំ', val: 1.8 },
                                          ].map((p) => {
                                            const isActive = Math.abs(dockScale - p.val) < 0.04;
                                            return (
                                              <button
                                                key={p.val}
                                                type="button"
                                                onClick={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                  changeDockScale(p.val);
                                                }}
                                                className={`dock-preset-chip ${isActive ? 'active' : ''}`}
                                                style={{ textAlign: 'center', fontSize: '0.6rem', padding: '2px 4px', whiteSpace: 'nowrap' }}
                                              >
                                                {p.label}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* ========================================================
            ENTERPRISE BACKUP & RESTORE DATABASE CONTROLS (TWO BUTTONS)
           ======================================================== */}
        {role === 'ADMIN' && (
          <div
            style={{
              padding: isCollapsed ? '8px 4px' : '8px 10px 10px',
              backgroundColor: currentTheme.isLight ? 'rgba(0, 0, 0, 0.02)' : 'rgba(0, 0, 0, 0.22)',
            }}
          >
            {isCollapsed ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  disabled={isBackupLoading}
                  onMouseEnter={(e) =>
                    handleMouseEnterItem(e, {
                      icon: '💾',
                      titleKh: 'Backup មូលដ្ឋានទិន្នន័យ',
                      titleEn: 'Full Database Backup (JSON)',
                      desc: 'ទាញយកឯកសារបម្រុងទុកទិន្នន័យពេញលេញ រួមមានបុគ្គលិក វត្តមាន និងប្រាក់ខែទាំងអស់។',
                      category: 'ទិន្នន័យ',
                    })
                  }
                  onMouseLeave={handleMouseLeaveItem}
                  title="Backup Database (ទាញយកទិន្នន័យទុក)"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    backgroundColor: 'rgba(16, 185, 129, 0.15)',
                    color: '#34d399',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: '1rem',
                  }}
                >
                  {isBackupLoading ? '⏳' : '📥'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsRestoreModalOpen(true)}
                  onMouseEnter={(e) =>
                    handleMouseEnterItem(e, {
                      icon: '🔄',
                      titleKh: 'Restore មូលដ្ឋានទិន្នន័យ',
                      titleEn: 'Database Restore (JSON)',
                      desc: 'បញ្ចូលឯកសារទិន្នន័យបម្រុងទុក JSON ចូលទៅក្នុង Database វិញដោយសុវត្ថិភាព។',
                      category: 'ទិន្នន័យ',
                    })
                  }
                  onMouseLeave={handleMouseLeaveItem}
                  title="Restore Database (បញ្ចូលទិន្នន័យត្រឡប់មកវិញ)"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    color: '#fbbf24',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: '1rem',
                  }}
                >
                  🔄
                </button>
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: currentTheme.cardBg,
                  border: `1px solid ${currentTheme.cardBorder}`,
                  borderRadius: '12px',
                  padding: '9px 10px',
                  boxShadow: '0 3px 10px rgba(0, 0, 0, 0.1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.92rem' }}>🗄️</span>
                    <span className="kh-text" style={{ fontSize: '0.78rem', fontWeight: 700, color: currentTheme.textColor }}>
                      {currentLocale === 'en' ? 'Database Backup' : (currentLocale === 'zh' ? '数据库备份与还原' : 'មូលដ្ឋានទិន្នន័យ (Database)')}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.62rem', color: '#10b981', fontWeight: 700, backgroundColor: 'rgba(16, 185, 129, 0.15)', padding: '1px 6px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                    ONLINE
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {/* Backup Button */}
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    disabled={isBackupLoading}
                    onMouseEnter={(e) =>
                      handleMouseEnterItem(e, {
                        icon: '💾',
                        titleKh: currentLocale === 'en' ? 'Database Backup' : (currentLocale === 'zh' ? '完整数据库备份' : 'Backup មូលដ្ឋានទិន្នន័យ'),
                        titleEn: currentLocale === 'en' ? 'Full JSON Export' : (currentLocale === 'zh' ? 'JSON数据导出' : 'Full Database Backup (JSON)'),
                        desc: currentLocale === 'en'
                          ? 'Download complete database backup including employees, attendance, and payroll.'
                          : currentLocale === 'zh'
                          ? '下载包含员工、考勤与薪资等全部系统数据的完整JSON备份。'
                          : 'ទាញយកឯកសារបម្រុងទុកទិន្នន័យពេញលេញ រួមមានបុគ្គលិក វត្តមាន និងប្រាក់ខែទាំងអស់។',
                        category: currentLocale === 'en' ? 'Data Management' : (currentLocale === 'zh' ? '数据维护' : 'ទិន្នន័យ'),
                      })
                    }
                    onMouseLeave={handleMouseLeaveItem}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '7px 8px',
                      borderRadius: '8px',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(5, 150, 105, 0.35) 100%)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      transition: 'all 0.18s ease',
                      boxShadow: '0 2px 6px rgba(16, 185, 129, 0.2)',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    <span>{isBackupLoading ? '⏳' : '📥'}</span>
                    <span className="kh-text">
                      {isBackupLoading
                        ? (currentLocale === 'en' ? 'Saving...' : currentLocale === 'zh' ? '导出中...' : 'កំពុង...')
                        : (currentLocale === 'zh' ? '备份' : 'Backup')}
                    </span>
                  </button>

                  {/* Restore Button */}
                  <button
                    type="button"
                    onClick={() => setIsRestoreModalOpen(true)}
                    onMouseEnter={(e) =>
                      handleMouseEnterItem(e, {
                        icon: '🔄',
                        titleKh: currentLocale === 'en' ? 'Database Restore' : (currentLocale === 'zh' ? '数据库安全还原' : 'Restore មូលដ្ឋានទិន្នន័យ'),
                        titleEn: currentLocale === 'en' ? 'Import Backup JSON' : (currentLocale === 'zh' ? '导入备份数据' : 'Database Restore (JSON)'),
                        desc: currentLocale === 'en'
                          ? 'Restore database state safely from a previously exported JSON backup file.'
                          : currentLocale === 'zh'
                          ? '安全地将先前导出的JSON备份文件导入恢复到数据库中。'
                          : 'បញ្ចូលឯកសារទិន្នន័យបម្រុងទុក JSON ចូលទៅក្នុង Database វិញដោយសុវត្ថិភាព។',
                        category: currentLocale === 'en' ? 'Data Management' : (currentLocale === 'zh' ? '数据维护' : 'ទិន្នន័យ'),
                      })
                    }
                    onMouseLeave={handleMouseLeaveItem}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '7px 8px',
                      borderRadius: '8px',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(217, 119, 6, 0.35) 100%)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      transition: 'all 0.18s ease',
                      boxShadow: '0 2px 6px rgba(245, 158, 11, 0.2)',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    <span>🔄</span>
                    <span className="kh-text">{currentLocale === 'zh' ? '还原' : 'Restore'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESTORE POPUP MODAL */}
        {isRestoreModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              backdropFilter: 'blur(5px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
          >
            <div
              style={{
                backgroundColor: '#0f172a',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '16px',
                padding: '24px',
                width: '100%',
                maxWidth: '440px',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
                color: '#f8fafc',
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.4rem' }}>🔄</span>
                  <div>
                    <h3 className="kh-text" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#ffffff' }}>
                      Restore មូលដ្ឋានទិន្នន័យ (Restore Database)
                    </h3>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>បញ្ចូលទិន្នន័យពី File Backup ត្រឡប់មកវិញ</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsRestoreModalOpen(false);
                    setRestoreStatus(null);
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '10px', padding: '12px', marginBottom: '16px', fontSize: '0.8rem', color: '#fef3c7' }}>
                ⚠️ <strong>ការណែនាំ៖</strong> សូមជ្រើសរើស File Backup (`.json`) ដែលលោកអ្នកបានទាញយកពីប៊ូតុង Backup។ ទិន្នន័យនៅក្នុង File នោះនឹងត្រូវបានបញ្ចូលចូល Database វិញដោយសុវត្ថិភាព។
              </div>

              {restoreStatus && (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    marginBottom: '16px',
                    fontSize: '0.82rem',
                    backgroundColor: restoreStatus.loading
                      ? 'rgba(59, 130, 246, 0.15)'
                      : restoreStatus.success
                      ? 'rgba(16, 185, 129, 0.15)'
                      : 'rgba(239, 68, 68, 0.15)',
                    border: `1px solid ${
                      restoreStatus.loading
                        ? 'rgba(59, 130, 246, 0.4)'
                        : restoreStatus.success
                        ? 'rgba(16, 185, 129, 0.4)'
                        : 'rgba(239, 68, 68, 0.4)'
                    }`,
                    color: restoreStatus.loading
                      ? '#93c5fd'
                      : restoreStatus.success
                      ? '#86efac'
                      : '#fca5a5',
                  }}
                >
                  {restoreStatus.loading && '⏳ '}
                  {restoreStatus.message}
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={restoreStatus?.loading}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px dashed #60a5fa',
                    backgroundColor: 'rgba(59, 130, 246, 0.12)',
                    color: '#93c5fd',
                    fontWeight: 700,
                    cursor: restoreStatus?.loading ? 'not-allowed' : 'pointer',
                    fontSize: '0.88rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.22)')}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.12)')}
                >
                  <span>📂</span>
                  <span className="kh-text">ជ្រើសរើស File Backup (.json) ដើម្បី Restore</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRestoreModalOpen(false);
                    setRestoreStatus(null);
                    setPendingRestoreFile(null);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  បោះបង់ (Cancel)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ELEGANT CONFIRMATION MODAL ALERT */}
        {pendingRestoreFile && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              backdropFilter: 'blur(8px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            <div
              style={{
                backgroundColor: '#111c35',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '18px',
                padding: '26px',
                width: '100%',
                maxWidth: '430px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 25px rgba(245, 158, 11, 0.15)',
                color: '#f8fafc',
                textAlign: 'center',
              }}
            >
              {/* Animated Warning Icon */}
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  border: '2px solid rgba(245, 158, 11, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.8rem',
                  margin: '0 auto 16px auto',
                  boxShadow: '0 0 16px rgba(245, 158, 11, 0.25)',
                }}
              >
                ⚠️
              </div>

              <h3 className="kh-text" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', margin: '0 0 8px 0' }}>
                បញ្ជាក់ការ Restore ទិន្នន័យ
              </h3>

              <p className="kh-text" style={{ fontSize: '0.86rem', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                តើលោកអ្នកពិតជាចង់បញ្ចូលទិន្នន័យពី File ខាងក្រោមនេះត្រឡប់ទៅក្នុង Database វិញមែនទេ?
              </p>

              {/* File Pill Badge */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  marginBottom: '20px',
                  fontSize: '0.82rem',
                  color: '#93c5fd',
                  fontWeight: 600,
                  wordBreak: 'break-all',
                }}
              >
                <span>📄</span>
                <span>{pendingRestoreFile.name}</span>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  ({(pendingRestoreFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setPendingRestoreFile(null)}
                  style={{
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
                    e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
                    e.currentTarget.style.color = '#94a3b8';
                  }}
                >
                  <span className="kh-text">បោះបង់ (Cancel)</span>
                </button>

                <button
                  type="button"
                  onClick={confirmAndExecuteRestore}
                  style={{
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#ffffff',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    boxShadow: '0 4px 14px rgba(245, 158, 11, 0.4)',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                  onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                >
                  <span className="kh-text">យល់ព្រម Restore</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Area */}
        <div
          style={{
            padding: isCollapsed ? '12px 4px' : '12px 10px',
            borderTop: `1px solid ${currentTheme.borderRight}`,
            fontSize: '0.7rem',
            color: currentTheme.textMuted,
            textAlign: 'center',
            background: currentTheme.footerBg,
          }}
        >
          {isCollapsed ? (
            <div style={{ fontWeight: 'bold', fontSize: '0.65rem' }}>v1.0</div>
          ) : (
            <>
              <div style={{ marginBottom: '2px', fontWeight: 700, color: currentTheme.textColor }}>HRM Enterprise Portal</div>
              <div className="kh-text" style={{ fontSize: '0.65rem', opacity: 0.8 }}>
                {currentLocale === 'en' ? 'Copyright by Mr.Hun Bora' : (currentLocale === 'zh' ? '版权所有 Mr.Hun Bora' : 'រក្សាសិទ្ធិដោយ Mr.Hun Bora')}
              </div>
            </>
          )}
        </div>

        {/* DRAG RESIZE HANDLE */}
        {!isCollapsed && (
          <div
            className={`resize-handle ${isResizing ? 'active' : ''}`}
            onMouseDown={startResizing}
            title={currentLocale === 'en' ? 'Drag to resize sidebar' : (currentLocale === 'zh' ? '拖拽调整侧边栏宽度' : 'អូសដើម្បីពង្រីក ឬបង្រួម (Drag to Resize)')}
          >
            <div className="resize-indicator" />
          </div>
        )}

        {/* FLOATING HOVER POP-UP CARD (Glassmorphism Preview) */}
        {hoverPopup && (
          <div
            style={{
              position: 'fixed',
              top: `${hoverPopup.top}px`,
              left: `${hoverPopup.left}px`,
              transform: 'translateY(-50%)',
              zIndex: 9999,
              pointerEvents: 'none',
              width: '280px',
              animation: 'hoverPopIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              backgroundColor: currentTheme.isLight
                ? 'rgba(255, 255, 255, 0.96)'
                : 'rgba(15, 23, 42, 0.92)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: currentTheme.isLight
                ? '1px solid rgba(0, 0, 0, 0.1)'
                : '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: '14px',
              padding: '14px 16px',
              boxShadow: currentTheme.isLight
                ? '0 20px 45px -8px rgba(0, 0, 0, 0.16), 0 0 0 1px rgba(0, 0, 0, 0.05)'
                : '0 24px 50px -8px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08)',
              color: currentTheme.isLight ? '#0f172a' : '#f8fafc',
            }}
          >
            {/* Left pointer notch/arrow */}
            <div
              style={{
                position: 'absolute',
                left: '-6px',
                top: '50%',
                transform: 'translateY(-50%) rotate(45deg)',
                width: '12px',
                height: '12px',
                backgroundColor: currentTheme.isLight
                  ? 'rgba(255, 255, 255, 0.96)'
                  : 'rgba(15, 23, 42, 0.92)',
                borderLeft: currentTheme.isLight
                  ? '1px solid rgba(0, 0, 0, 0.1)'
                  : '1px solid rgba(255, 255, 255, 0.16)',
                borderBottom: currentTheme.isLight
                  ? '1px solid rgba(0, 0, 0, 0.1)'
                  : '1px solid rgba(255, 255, 255, 0.16)',
              }}
            />

            {/* Header: Icon + Category + Title */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  flexShrink: 0,
                  background: currentTheme.isLight
                    ? 'rgba(59, 130, 246, 0.12)'
                    : 'rgba(59, 130, 246, 0.22)',
                  border: currentTheme.isLight
                    ? '1px solid rgba(59, 130, 246, 0.25)'
                    : '1px solid rgba(59, 130, 246, 0.35)',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
                }}
              >
                {hoverPopup.icon}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                {hoverPopup.category && (
                  <div
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      color: currentTheme.accent,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginBottom: '2px',
                    }}
                  >
                    {hoverPopup.category}
                  </div>
                )}
                <div
                  className="kh-text"
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    lineHeight: 1.3,
                    color: currentTheme.isLight ? '#0f172a' : '#ffffff',
                  }}
                >
                  {hoverPopup.titleKh}
                </div>
                {hoverPopup.titleEn && (
                  <div
                    style={{
                      fontSize: '0.72rem',
                      color: currentTheme.isLight ? '#64748b' : '#94a3b8',
                      fontWeight: 500,
                      lineHeight: 1.2,
                    }}
                  >
                    {hoverPopup.titleEn}
                  </div>
                )}
              </div>
            </div>

            {/* Khmer Description */}
            {hoverPopup.desc && (
              <div
                className="kh-text"
                style={{
                  fontSize: '0.78rem',
                  lineHeight: 1.45,
                  color: currentTheme.isLight ? '#334155' : '#cbd5e1',
                  backgroundColor: currentTheme.isLight
                    ? 'rgba(0, 0, 0, 0.03)'
                    : 'rgba(255, 255, 255, 0.04)',
                  padding: '7px 10px',
                  borderRadius: '8px',
                  border: currentTheme.isLight
                    ? '1px solid rgba(0, 0, 0, 0.05)'
                    : '1px solid rgba(255, 255, 255, 0.06)',
                  marginBottom: '8px',
                }}
              >
                {hoverPopup.desc}
              </div>
            )}

            {/* Action hint pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.68rem',
                color: currentTheme.accent,
                fontWeight: 600,
                opacity: 0.9,
              }}
            >
              <span>✨</span>
              <span className="kh-text">
                {currentLocale === 'en'
                  ? 'Click to open this section'
                  : currentLocale === 'zh'
                  ? '点击进入此功能'
                  : 'ចុចដើម្បីដំណើរការមុខងារនេះ'}
              </span>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
