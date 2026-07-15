import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Cpu, Wallet, Zap, CreditCard, FolderOpen, Globe, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';

interface Overview {
  aiRequestsToday: number;
  totalTransactions: number;
  relaySuccess: number;
  creditsRemaining: number;
  activeProjects: number;
  walletsCreated: number;
  totalDomains: number;
}

interface Activity {
  id: string;
  type: string;
  description: string;
  projectName: string | null;
  createdAt: string;
}

const STAT_ICONS: Record<string, React.ElementType> = {
  ai: Cpu, tx: Wallet, relay: Zap, credits: CreditCard,
  projects: FolderOpen, wallets: Wallet, domains: Globe,
};

function StatCard({ label, value, icon: Icon, sub, accent }: {
  label: string; value: string | number; icon: React.ElementType; sub?: string; accent?: boolean;
}) {
  return (
    <div className="bg-[#111] border border-white/5 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/40 font-medium">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? 'bg-[#a8ff3e]/15' : 'bg-white/5'}`}>
          <Icon className={`w-4 h-4 ${accent ? 'text-[#a8ff3e]' : 'text-white/50'}`} />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        {sub && <p className="text-xs text-white/30 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function ActivityIcon({ type }: { type: string }) {
  const map: Record<string, string> = {
    'ai.chat': '🤖', 'ai.image': '🖼️', 'wallet.created': '💰',
    'project.created': '📁', 'domain.registered': '🌐',
    'key.created': '🔑', 'billing.topup': '💳',
  };
  return <span className="text-lg">{map[type] ?? '⚡'}</span>;
}

export default function OverviewPage() {
  const { data: overview, isLoading } = useQuery<Overview>({
    queryKey: ['overview'],
    queryFn: () => api.get('/api/overview'),
    refetchInterval: 30000,
  });

  const { data: activity } = useQuery<Activity[]>({
    queryKey: ['activity'],
    queryFn: () => api.get('/api/activity?limit=8'),
    refetchInterval: 30000,
  });

  const { data: aiPoints } = useQuery({
    queryKey: ['analytics', 'ai', 'week'],
    queryFn: () => api.get<{ timestamp: string; value: number }[]>('/api/analytics/ai?period=week'),
  });

  const chartData = aiPoints?.map(p => ({
    date: new Date(p.timestamp).toLocaleDateString('en', { weekday: 'short' }),
    requests: p.value,
  })) ?? [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-24 bg-white/5 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const ov = overview!;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div>
        <h1 className="text-xl font-bold text-white">Overview</h1>
        <p className="text-sm text-white/40 mt-0.5">Your platform at a glance</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="AI Requests Today" value={ov.aiRequestsToday.toLocaleString()} icon={Cpu} accent />
        <StatCard label="Transactions" value={ov.totalTransactions.toLocaleString()} icon={Wallet} />
        <StatCard label="Relay Success" value={`${ov.relaySuccess}%`} icon={Zap} sub="Past 30 days" />
        <StatCard label="Credits" value={ov.creditsRemaining.toLocaleString()} icon={CreditCard} sub="Remaining" accent />
        <StatCard label="Active Projects" value={ov.activeProjects} icon={FolderOpen} />
        <StatCard label="Wallets" value={ov.walletsCreated} icon={Wallet} />
        <StatCard label="Domains" value={ov.totalDomains} icon={Globe} />
        <StatCard label="Uptime" value="99.97%" icon={TrendingUp} sub="30-day SLA" accent />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* AI requests chart */}
        <div className="lg:col-span-2 bg-[#111] border border-white/5 rounded-xl p-4">
          <p className="text-sm font-semibold text-white mb-4">AI Requests — Last 7 Days</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a8ff3e" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#a8ff3e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#ffffff40', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#ffffff40', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #ffffff10', borderRadius: 8, color: '#fff' }}
                labelStyle={{ color: '#ffffff60' }}
              />
              <Area type="monotone" dataKey="requests" stroke="#a8ff3e" strokeWidth={2} fill="url(#grad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Activity feed */}
        <div className="bg-[#111] border border-white/5 rounded-xl p-4">
          <p className="text-sm font-semibold text-white mb-3">Recent Activity</p>
          <div className="space-y-3">
            {activity?.length === 0 && (
              <p className="text-xs text-white/30 text-center py-4">No activity yet</p>
            )}
            {activity?.map(a => (
              <div key={a.id} className="flex items-start gap-2.5">
                <ActivityIcon type={a.type} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white/80 leading-tight">{a.description}</p>
                  <p className="text-[10px] text-white/30 mt-0.5">
                    {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
