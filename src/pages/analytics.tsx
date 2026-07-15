import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface DataPoint { timestamp: string; value: number; }
interface AnalyticsOverview {
  totalRequests: number; totalTokens: number; totalTransactions: number;
  avgLatencyMs: number; errorRate: number; timePoints: DataPoint[];
}

const TOOLTIP_STYLE = { background: '#1a1a1a', border: '1px solid #ffffff10', borderRadius: 8, color: '#fff' };

function fmt(ts: string, period: string) {
  const d = new Date(ts);
  if (period === 'day') return `${d.getHours()}:00`;
  if (period === 'week') return d.toLocaleDateString('en', { weekday: 'short' });
  return d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
}

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');

  const { data: overview } = useQuery<AnalyticsOverview>({
    queryKey: ['analytics-overview', period],
    queryFn: () => api.get(`/api/analytics/overview?period=${period}`),
  });

  const { data: aiPoints = [] } = useQuery<DataPoint[]>({
    queryKey: ['analytics-ai', period],
    queryFn: () => api.get(`/api/analytics/ai?period=${period}`),
  });

  const { data: reqPoints = [] } = useQuery<DataPoint[]>({
    queryKey: ['analytics-requests', period],
    queryFn: () => api.get(`/api/analytics/requests?period=${period}`),
  });

  const aiData = aiPoints.map(p => ({ date: fmt(p.timestamp, period), value: p.value }));
  const reqData = reqPoints.map(p => ({ date: fmt(p.timestamp, period), value: p.value }));

  const stats = [
    { label: 'Total AI Requests', value: overview?.totalRequests.toLocaleString() ?? '—' },
    { label: 'Total Tokens', value: overview?.totalTokens.toLocaleString() ?? '—' },
    { label: 'Transactions', value: overview?.totalTransactions.toLocaleString() ?? '—' },
    { label: 'Avg Latency', value: overview ? `${Math.round(overview.avgLatencyMs)}ms` : '—' },
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Analytics</h1>
          <p className="text-sm text-white/40 mt-0.5">Usage trends and performance metrics</p>
        </div>
        <Select value={period} onValueChange={v => setPeriod(v as any)}>
          <SelectTrigger className="w-32 bg-white/5 border-white/10 text-white h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#1a1a1a] border-white/10">
            <SelectItem value="day">Last 24h</SelectItem>
            <SelectItem value="week">Last 7d</SelectItem>
            <SelectItem value="month">Last 30d</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(s => (
          <div key={s.label} className="bg-[#111] border border-white/5 rounded-xl p-4">
            <p className="text-xs text-white/40">{s.label}</p>
            <p className="text-2xl font-bold text-white mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#111] border border-white/5 rounded-xl p-4">
          <p className="text-sm font-semibold text-white mb-4">AI Requests</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={aiData}>
              <defs>
                <linearGradient id="aiGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a8ff3e" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#a8ff3e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#ffffff40', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#ffffff40', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="value" name="Requests" stroke="#a8ff3e" strokeWidth={2} fill="url(#aiGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#111] border border-white/5 rounded-xl p-4">
          <p className="text-sm font-semibold text-white mb-4">Transactions</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={reqData}>
              <XAxis dataKey="date" tick={{ fill: '#ffffff40', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#ffffff40', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" name="Txns" fill="#a8ff3e" opacity={0.7} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
