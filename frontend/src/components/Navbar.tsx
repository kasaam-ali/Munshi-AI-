import React from 'react';
import {
  BookOpen,
  Users,
  Moon,
  TrendingUp,
  ArrowUpRight,
  Bell,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'framer-motion';
import type { TabId } from '../types/api';
import { useLanguage } from '../lib/i18n';

interface NavbarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  sheetsConnected: boolean;
  sheetUrl: string | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
}

const NAV_SPRING = { type: 'spring' as const, stiffness: 450, damping: 34 };

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  sheetsConnected,
  sheetUrl,
  collapsed = false,
  onToggleCollapse,
  unreadNotifications = 0,
  onOpenNotifications,
}) => {
  const { language, setLanguage, t, isUrdu } = useLanguage();

  const tabs: {
    id: TabId;
    label: string;
    mobileLabel: string;
    icon: LucideIcon;
  }[] = [
    { id: 'entry', label: t.navEntry, mobileLabel: t.navEntryMobile, icon: Mic },
    { id: 'home', label: t.navHome, mobileLabel: t.navHomeMobile, icon: BookOpen },
    { id: 'customers', label: t.navCustomers, mobileLabel: t.navCustomersMobile, icon: Users },
    { id: 'closing', label: t.navClosing, mobileLabel: t.navClosingMobile, icon: Moon },
    { id: 'weekly', label: t.navWeekly, mobileLabel: t.navWeeklyMobile, icon: TrendingUp },
  ];

  return (
    <>
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-[#E2E8F0] lg:bg-white transition-[width] duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-[232px]'
        }`}
      >
        <div>
          {/* Original MunshiAI Logo Header + Collapse/Expand Toggle */}
          <div
            className={`border-b border-[#E2E8F0] ${
              collapsed ? 'px-3 py-4 flex flex-col items-center gap-2.5' : 'px-4 pt-4 pb-3.5'
            }`}
          >
            {collapsed ? (
              <>
                <img
                  src="/logo-mark.png"
                  alt="MunshiAI"
                  className="h-7 w-7 object-contain"
                />
                {onToggleCollapse && (
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    title="Open sidebar"
                    aria-label="Open sidebar"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <PanelLeftOpen strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectTab('entry')}
                    className="text-left focus:outline-none"
                  >
                    <img
                      src="/logo-full.png"
                      alt="MunshiAI"
                      className="h-11 w-auto max-w-[172px] object-contain"
                    />
                  </button>
                  {onToggleCollapse && (
                    <button
                      type="button"
                      onClick={onToggleCollapse}
                      title="Close sidebar"
                      aria-label="Close sidebar"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#1E293B]"
                    >
                      <PanelLeftClose strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between px-0.5">
                  <p className={`text-[12px] font-medium text-[#526580] ${isUrdu ? 'urdu-text py-1 overflow-visible' : ''}`}>
                    {t.shopName}
                  </p>
                  <span className="urdu-text text-[12px] font-medium text-[#526580]">
                    خودکار کھاتہ
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Primary Navigation with Soft Sky-Blue Active Pill */}
          <nav aria-label="Primary Navigation" className="px-3 py-4 space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  title={collapsed ? tab.label : undefined}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full flex h-9 items-center rounded-[10px] py-2 text-[14px] transition-colors focus:outline-none ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } ${
                    isActive
                      ? 'font-semibold text-white'
                      : 'font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0A1E3F]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={NAV_SPRING}
                      className="absolute inset-0 rounded-[10px] border border-[#1E3A5F] bg-[#1E3A5F] shadow-[0_6px_16px_-6px_rgba(30,58,95,0.45)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon
                      strokeWidth={1.85}
                      className={`h-[17px] w-[17px] shrink-0 ${
                        isActive ? 'text-[#10D475]' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <span className={isUrdu ? 'urdu-text text-[14px] leading-[2.1] py-1 overflow-visible' : 'truncate'}>
                        {tab.label}
                      </span>
                    )}
                  </span>
                  {isActive && !collapsed && (
                    <motion.span
                      layoutId="activeNavDot"
                      transition={NAV_SPRING}
                      className="relative z-10 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10D475] shadow-[0_0_8px_#10D475]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Minimal Footer Status */}
        <div className="border-t border-[#E2E8F0] px-3 py-3">
          <div
            className={`flex items-center rounded-lg bg-[#F8FAFC] py-2 text-[12px] font-medium text-[#526580] ${
              collapsed ? 'justify-center px-0' : 'gap-2 px-3'
            }`}
            title={sheetsConnected ? t.sheetSynced : t.localKhataDb}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                sheetsConnected ? 'bg-[#009B52]' : 'bg-[#D97706]'
              }`}
            />
            {!collapsed && <span>{sheetsConnected ? t.sheetSynced : t.localKhataDb}</span>}
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white/90 px-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => onSelectTab('entry')}
          className="text-left focus:outline-none"
        >
          <img
            src="/logo-full.png"
            alt="MunshiAI"
            className="h-8 w-auto object-contain"
          />
        </button>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Language Toggle"
            className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
          >
            <button
              type="button"
              onClick={() => setLanguage('roman')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                language === 'roman'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-[#64748B]'
              }`}
            >
              Roman
            </button>
            <button
              type="button"
              onClick={() => setLanguage('urdu')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors urdu-text overflow-visible ${
                language === 'urdu'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-[#64748B]'
              }`}
            >
              اردو
            </button>
          </div>

          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t.liveSheet}
              aria-label={t.liveSheet}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#1E293B]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  sheetsConnected ? 'bg-[#009B52]' : 'bg-[#D97706]'
                }`}
              />
              <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            </a>
          )}

          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#1E293B]"
            >
              <Bell strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-medium text-white tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Mobile Floating Bottom Pill Dock */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-3 inset-x-3 z-40 grid grid-cols-5 rounded-2xl border border-[#E2E8F0] bg-white/95 p-1.5 shadow-[0_10px_30px_-8px_rgba(30,58,95,0.22)] backdrop-blur-xl lg:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-[10px] py-2 text-[11px] font-medium transition-colors ${
                isActive ? 'text-white' : 'text-[#64748B]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobileNavPill"
                  transition={NAV_SPRING}
                  className="absolute inset-0 rounded-[10px] border border-[#1E3A5F] bg-[#1E3A5F] shadow-[0_4px_12px_-4px_rgba(30,58,95,0.45)]"
                  aria-hidden="true"
                />
              )}
              <Icon
                strokeWidth={1.75}
                className={`relative z-10 h-4 w-4 ${isActive ? 'text-[#10D475]' : ''}`}
                aria-hidden="true"
              />
              <span className={`relative z-10 ${isUrdu ? 'urdu-text text-[11px] py-1 overflow-visible' : ''}`}>
                {tab.mobileLabel}
              </span>
              {isActive && (
                <motion.span
                  layoutId="mobileNavDot"
                  transition={NAV_SPRING}
                  className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[#10D475]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
