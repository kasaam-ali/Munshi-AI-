import React from 'react';
import {
  BookOpen,
  Users,
  Moon,
  TrendingUp,
  ExternalLink,
  Eye,
  FileSpreadsheet,
} from 'lucide-react';
import type { TabId } from '../types/api';

interface NavbarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  inspectorMode: boolean;
  onToggleInspector: () => void;
  sheetsConnected: boolean;
  sheetUrl: string | null;
}

const TABS: { id: TabId; label: string; subLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Aaj Ka Khata', subLabel: 'Home & Entry', icon: BookOpen },
  { id: 'customers', label: 'Customers & Vasooli', subLabel: 'Khata & Limits', icon: Users },
  { id: 'closing', label: 'Raat Ka Hisaab', subLabel: 'Daily Closing', icon: Moon },
  { id: 'weekly', label: 'Hafta & Stock Radar', subLabel: 'Weekly & Restock', icon: TrendingUp },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  inspectorMode,
  onToggleInspector,
  sheetsConnected,
  sheetUrl,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857] text-white shadow-sm">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  MunshiAI
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#047857] border border-emerald-200">
                  Al-Madina Karyana
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Aap ka digital dukandar munshi
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {sheetUrl ? (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#047857] transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Google Sheet</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  sheetsConnected
                    ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sheetsConnected ? 'Sheet Synced' : 'Local Khata Mode'}</span>
              </span>
            )}

            {/* Subtle Judge / Loop Inspector Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={inspectorMode}
              onClick={onToggleInspector}
              title="Toggle Judge / Loop Inspector"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-400 ${
                inspectorMode
                  ? 'border-slate-800 bg-slate-900 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Judge / Loop Inspector</span>
              <span className="sm:hidden">Inspector</span>
              <span
                className={`ml-0.5 inline-block h-2 w-2 rounded-full ${
                  inspectorMode ? 'bg-emerald-400' : 'bg-slate-300'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Primary Navigation" className="-mb-px flex gap-1 overflow-x-auto pb-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition focus:outline-none ${
                  isActive
                    ? 'border-[#047857] text-[#047857]'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-[#047857]' : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
