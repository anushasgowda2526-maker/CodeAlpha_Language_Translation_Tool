import {
  Bookmark,
  Globe,
  History,
  Languages,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/translation';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  historyCount: number;
  savedCount: number;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof Languages;
  count?: number;
}

export function LinguaProLogo({ showText = true }: { showText?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-8 h-8 rounded-lg bg-[#14213D] flex items-center justify-center shrink-0">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6.5C4 5.67157 4.67157 5 5.5 5H13.5C14.3284 5 15 5.67157 15 6.5V12.5C15 13.3284 14.3284 14 13.5 14H8.5L5 16.8V14H5.5C4.67157 14 4 13.3284 4 12.5V6.5Z"
            fill="#FFFFFF"
          />
          <path
            d="M11 10.5C11 9.67157 11.6716 9 12.5 9H18.5C19.3284 9 20 9.67157 20 10.5V16C20 16.8284 19.3284 17.5 18.5 17.5H19V20L15.8 17.5H12.5C11.6716 17.5 11 16.8284 11 16V10.5Z"
            fill="#7189F5"
            fillOpacity="0.92"
          />
        </svg>
      </div>
      {showText && (
        <span className="font-display text-[17px] font-bold tracking-tight text-[#14213D] whitespace-nowrap">
          LinguaPro
        </span>
      )}
    </div>
  );
}

export function Sidebar({
  activeSection,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  historyCount,
  savedCount,
}: SidebarProps) {
  const navItems: NavItem[] = [
    { id: 'translate', label: 'Translate', icon: Languages },
    { id: 'history', label: 'Translation History', icon: History, count: historyCount },
    { id: 'saved', label: 'Saved Translations', icon: Bookmark, count: savedCount },
    { id: 'library', label: 'Language Library', icon: Globe },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (isMobileDrawer: boolean) => {
    const isExpanded = isMobileDrawer || !collapsed;

    return (
      <div className="flex flex-col h-full bg-white border-r border-[#E5EAF2]">
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[#E5EAF2] shrink-0 ${
            isExpanded ? 'justify-between px-5' : 'justify-center px-3'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect('translate')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6] rounded-lg"
            title="LinguaPro Translate"
          >
            <LinguaProLogo showText={isExpanded} />
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={!isExpanded ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center rounded-lg text-[14px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6] ${
                  isExpanded ? 'justify-between px-3 py-2.5' : 'justify-center px-2 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#EEF3FE] text-[#14213D] font-semibold'
                    : 'text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-[#356AE6]' : 'text-[#667085]'
                    }`}
                  />
                  {isExpanded && (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  )}
                </span>
                {isExpanded && typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-[12px] font-mono tabular-nums ml-2 shrink-0 ${
                      isActive ? 'text-[#356AE6] font-semibold' : 'text-[#667085]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer / Collapse Control */}
        <div className="p-3 border-t border-[#E5EAF2] shrink-0">
          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`w-full flex items-center rounded-lg text-[13px] font-medium text-[#667085] hover:text-[#172033] hover:bg-[#F7F9FC] transition-colors py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#356AE6] ${
                isExpanded ? 'gap-2.5 px-3' : 'justify-center px-2'
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="w-[18px] h-[18px] shrink-0" />
                  <span className="whitespace-nowrap">Collapse sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#14213D]/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-xl">
            {navContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
