import React from 'react';
import {
  BookOpen,
  Users,
  Moon,
  TrendingUp,
  ArrowUpRight,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
  FileSpreadsheet,
  Bell,
  Mic,
  type LucideIcon,
} from 'lucide-react';
import type { TabId } from '../types/api';

interface NavbarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  inspectorMode: boolean;
  onToggleInspector: () => void;
  sheetsConnected: boolean;
  sheetUrl: string | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
}

const TABS: {
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: LucideIcon;
}[] = [
  { id: 'entry', label: 'Bol Kar / Scan', mobileLabel: 'Entry', icon: Mic },
  { id: 'home', label: 'Aaj Ka Khata', mobileLabel: 'Khata', icon: BookOpen },
  { id: 'customers', label: 'Customers & Vasooli', mobileLabel: 'Vasooli', icon: Users },
  { id: 'closing', label: 'Raat Ka Hisaab', mobileLabel: 'Closing', icon: Moon },
  { id: 'weekly', label: 'Hafta & Stock', mobileLabel: 'Radar', icon: TrendingUp },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  inspectorMode,
  onToggleInspector,
  sheetsConnected,
  sheetUrl,
  collapsed = false,
  onToggleCollapse,
  unreadNotifications = 0,
  onOpenNotifications,
}) => {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-[#E5E2D9] lg:bg-[#EFECE4] transition-[width] duration-200 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-[248px]'
        }`}
      >
        <div>
          {/* Wordmark + Collapse/Expand Toggle */}
          <div
            className={`border-b border-[#E5E2D9] ${
              collapsed ? 'px-3 py-5 flex items-center justify-center' : 'px-5 pt-5 pb-4'
            }`}
          >
            {collapsed ? (
              <div className="flex flex-col items-center gap-2.5">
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] text-[#141413] transition-colors hover:bg-[#FAF9F5]"
                  >
                    <PanelLeftOpen strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/logo-full.png"
                    alt="MunshiAI"
                    className="h-11 w-auto max-w-[172px] object-contain"
                  />
                  {onToggleCollapse && (
                    <button
                      type="button"
                      onClick={onToggleCollapse}
                      title="Close sidebar"
                      aria-label="Close sidebar"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B6860] transition-colors hover:bg-[#FAF9F5] hover:text-[#141413]"
                    >
                      <PanelLeftClose strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <p className="text-xs text-[#6B6860]">Al-Madina Karyana</p>
                  <span className="urdu-text text-xs font-medium text-[#6B6860]">
                    خودکار کھاتہ
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary Navigation" className="px-3 py-4 space-y-1">
            {TABS.map((tab) => {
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
                  className={`w-full flex items-center rounded-lg py-2 text-[13px] font-medium transition-colors focus:outline-none ${
                    collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                  } ${
                    isActive
                      ? 'bg-[#FFFFFF] text-[#141413] border border-[#E5E2D9] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                      : 'border border-transparent text-[#6B6860] hover:bg-[#FAF9F5]/70 hover:text-[#141413]'
                  }`}
                >
                  <Icon
                    strokeWidth={1.75}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#0F6E4F]' : 'text-[#6B6860]'
                    }`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{tab.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Stack */}
        <div className="px-3 py-4 border-t border-[#E5E2D9] space-y-2">
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              title="Munshi Alerts (Stock, 10 PM Closing, Vasooli)"
              aria-label="Open notifications"
              className={`w-full flex items-center rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5] ${
                collapsed ? 'justify-center px-0' : 'justify-between px-3'
              }`}
            >
              {collapsed ? (
                <span className="relative flex items-center justify-center">
                  <Bell strokeWidth={1.75} className="h-4 w-4 text-[#141413]" aria-hidden="true" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#C81E1E]" />
                  )}
                </span>
              ) : (
                <>
                  <span className="flex items-center gap-2">
                    <Bell strokeWidth={1.75} className="h-3.5 w-3.5 text-[#141413]" aria-hidden="true" />
                    <span>Alerts &amp; 10 PM</span>
                  </span>
                  {unreadNotifications > 0 && (
                    <span className="rounded-full bg-[#C81E1E] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#FFFFFF] tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                </>
              )}
            </button>
          )}

          {sheetUrl ? (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Google Sheet"
              aria-label="Open Google Sheet"
              className={`flex items-center rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#FAF9F5] ${
                collapsed ? 'justify-center px-0' : 'justify-between px-3'
              }`}
            >
              {collapsed ? (
                <span className="relative flex items-center justify-center">
                  <FileSpreadsheet strokeWidth={1.75} className="h-4 w-4 text-[#0F6E4F]" aria-hidden="true" />
                  <span
                    className={`absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full ${
                      sheetsConnected ? 'bg-[#0F6E4F]' : 'bg-[#B45309]'
                    }`}
                  />
                </span>
              ) : (
                <>
                  <span className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        sheetsConnected ? 'bg-[#0F6E4F]' : 'bg-[#B45309]'
                      }`}
                    />
                    <span>Google Sheet</span>
                  </span>
                  <ArrowUpRight strokeWidth={1.75} className="h-3.5 w-3.5 text-[#6B6860]" aria-hidden="true" />
                </>
              )}
            </a>
          ) : (
            <div
              title={sheetsConnected ? 'Sheet Synced' : 'Local Khata DB'}
              className={`flex items-center rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] py-2 text-xs font-medium text-[#6B6860] ${
                collapsed ? 'justify-center px-0' : 'gap-2 px-3'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sheetsConnected ? 'bg-[#0F6E4F]' : 'bg-[#6B6860]'
                }`}
              />
              {!collapsed && <span>{sheetsConnected ? 'Sheet Synced' : 'Local Khata DB'}</span>}
            </div>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={inspectorMode}
            onClick={onToggleInspector}
            title="Toggle Judge / Loop Inspector"
            aria-label="Toggle Judge Inspector"
            className={`w-full flex items-center rounded-lg border py-2 text-xs font-medium transition-colors focus:outline-none ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            } ${
              inspectorMode
                ? 'border-[#141413] bg-[#141413] text-[#FFFFFF]'
                : 'border-[#E5E2D9] bg-[#FFFFFF] text-[#6B6860] hover:text-[#141413]'
            }`}
          >
            {collapsed ? (
              <Terminal strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <span className="flex items-center gap-2">
                  <Terminal strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Judge Inspector</span>
                </span>
                <span
                  className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                    inspectorMode ? 'bg-[#0F6E4F]' : 'bg-[#E5E2D9]'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full bg-[#FFFFFF] transition-transform ${
                      inspectorMode ? 'translate-x-3' : 'translate-x-0'
                    }`}
                  />
                </span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E2D9] bg-[#EFECE4] px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2">
          <img
            src="/logo-full.png"
            alt="MunshiAI"
            className="h-8 w-auto object-contain"
          />
        </div>

        <div className="flex items-center gap-2">
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open notifications"
              className="relative inline-flex items-center justify-center rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] p-1.5 text-[#141413]"
            >
              <Bell strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C81E1E] px-1 font-mono text-[10px] font-medium text-[#FFFFFF] tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}

          {sheetUrl ? (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#141413]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sheetsConnected ? 'bg-[#0F6E4F]' : 'bg-[#B45309]'
                }`}
              />
              <span>Sheet</span>
              <ArrowUpRight strokeWidth={1.75} className="h-3 w-3 text-[#6B6860]" aria-hidden="true" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#6B6860]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sheetsConnected ? 'bg-[#0F6E4F]' : 'bg-[#6B6860]'
                }`}
              />
              <span>{sheetsConnected ? 'Synced' : 'Local'}</span>
            </span>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={inspectorMode}
            onClick={onToggleInspector}
            aria-label="Toggle Judge Inspector"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              inspectorMode
                ? 'border-[#141413] bg-[#141413] text-[#FFFFFF]'
                : 'border-[#E5E2D9] bg-[#FFFFFF] text-[#6B6860]'
            }`}
          >
            <Terminal strokeWidth={1.75} className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Judge</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-[#E5E2D9] bg-[#FFFFFF] lg:hidden"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#0F6E4F]' : 'text-[#6B6860]'
              }`}
            >
              <Icon strokeWidth={1.75} className="h-4 w-4" aria-hidden="true" />
              <span>{tab.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
