import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useWalletAuth } from '@/lib/walletAuth';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, FolderOpen, Cpu, Wallet, Zap, Globe,
  Key, BarChart2, CreditCard, Settings, LogOut, Menu,
  Sprout, ChevronDown, HardDrive, Terminal,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const NAV = [
  { href: '/app',           label: 'Overview',      icon: LayoutDashboard },
  { href: '/app/projects',  label: 'Projects',      icon: FolderOpen },
  { href: '/app/ai',        label: 'AI Playground', icon: Cpu },
  { href: '/app/files',     label: 'Files',         icon: HardDrive },
  { href: '/app/domains',   label: 'Domains',       icon: Globe },
  { href: '/app/wallets',   label: 'Wallets',       icon: Wallet },
  { href: '/app/relay',     label: 'Relay',         icon: Zap },
  { href: '/app/compute',   label: 'Compute',       icon: Terminal },
  { href: '/app/keys',      label: 'API Keys',      icon: Key },
  { href: '/app/analytics', label: 'Analytics',     icon: BarChart2 },
  { href: '/app/billing',   label: 'Billing',       icon: CreditCard },
  { href: '/app/settings',  label: 'Settings',      icon: Settings },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, disconnect } = useWalletAuth();

  const shortAddr = user?.walletAddress
    ? `${user.walletAddress.slice(0, 6)}…${user.walletAddress.slice(-4)}`
    : 'Wallet';

  const Sidebar = ({ mobile = false }) => (
    <div className={cn(
      'flex flex-col h-full bg-[#0f0f0f] border-r border-white/5',
      mobile ? 'w-full' : 'w-56'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-white/5">
        <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="Sprinkle" width={28} height={28} fetchPriority="high" style={{ width: 28, height: 28, objectFit: 'contain' }} />
        <span className="font-bold text-white text-sm">Sprinkle</span>
        <span className="text-[10px] text-white/30 ml-auto">v1.0</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/app' ? location === '/app' || location === '/app/' : location.startsWith(href);
          return (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
              <div className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer',
                active
                  ? 'bg-[#a8ff3e]/10 text-[#a8ff3e] font-medium'
                  : 'text-white/50 hover:text-white/80 hover:bg-white/5'
              )}>
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User / wallet */}
      <div className="p-2 border-t border-white/5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
              <Avatar className="w-7 h-7 shrink-0">
                <AvatarFallback className="bg-[#a8ff3e]/20 text-[#a8ff3e] text-xs font-bold">
                  {user?.walletAddress?.[2]?.toUpperCase() ?? 'W'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="text-xs font-medium text-white/90 truncate">{user?.name ?? shortAddr}</p>
                <p className="text-[10px] text-white/40 truncate font-mono">{shortAddr}</p>
              </div>
              <ChevronDown className="w-3 h-3 text-white/30 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44 bg-[#1a1a1a] border-white/10">
            <DropdownMenuItem
              className="text-red-400 cursor-pointer"
              onClick={disconnect}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex shrink-0">
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-64 z-10">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-white/5 bg-[#0f0f0f]">
          <div className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="Sprinkle" width={24} height={24} style={{ objectFit: 'contain' }} />
            <span className="font-bold text-sm">Sprinkle</span>
          </div>
          <div className="ml-auto text-[10px] text-white/30 font-mono">{shortAddr}</div>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav — horizontally scrollable, shows all pages */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0f0f0f]/95 backdrop-blur border-t border-white/5 flex overflow-x-auto z-40 px-1 py-1.5 gap-0.5 scrollbar-none">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/app' ? location === '/app' || location === '/app/' : location.startsWith(href);
          return (
            <Link key={href} href={href}>
              <div className={cn(
                'flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg shrink-0 transition-colors',
                active ? 'text-[#a8ff3e] bg-[#a8ff3e]/8' : 'text-white/35 hover:text-white/70'
              )}>
                <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                <span className="text-[9px] font-medium whitespace-nowrap">{label.split(' ')[0]}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
