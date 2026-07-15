import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Zap, CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';

interface RelayTx {
  id: string; txHash: string; status: string; relayNode: string | null;
  gasSponsored: string | null; executionTimeMs: number | null; retryCount: number;
  chain: string; logs: string[]; createdAt: string;
}
interface RelayStats {
  totalTransactions: number; successRate: number; avgExecutionTimeMs: number;
  totalGasSponsored: string; pendingCount: number; runningCount: number;
}

const STATUS_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  completed: { color: 'text-[#a8ff3e]', icon: CheckCircle2 },
  pending: { color: 'text-yellow-400', icon: Clock },
  running: { color: 'text-blue-400', icon: Zap },
  failed: { color: 'text-red-400', icon: AlertCircle },
};

function truncateHash(h: string) { return `${h.slice(0, 10)}...${h.slice(-6)}`; }

export default function RelayPage() {
  const { data: txns = [], isLoading } = useQuery<RelayTx[]>({
    queryKey: ['relay-txns'],
    queryFn: () => api.get('/api/relay/transactions'),
    refetchInterval: 10000,
  });

  const { data: stats } = useQuery<RelayStats>({
    queryKey: ['relay-stats'],
    queryFn: () => api.get('/api/relay/stats'),
    refetchInterval: 15000,
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div>
        <h1 className="text-xl font-bold text-white">Relay</h1>
        <p className="text-sm text-white/40 mt-0.5">Gas-sponsored transaction relay network</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Txns', value: stats?.totalTransactions.toLocaleString() ?? '—' },
          { label: 'Success Rate', value: stats ? `${stats.successRate}%` : '—', accent: true },
          { label: 'Avg Exec Time', value: stats ? `${Math.round(stats.avgExecutionTimeMs)}ms` : '—' },
          { label: 'Pending', value: stats?.pendingCount.toLocaleString() ?? '—' },
        ].map(s => (
          <div key={s.label} className="bg-[#111] border border-white/5 rounded-xl p-4">
            <p className="text-xs text-white/40">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.accent ? 'text-[#a8ff3e]' : 'text-white'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Transactions table */}
      <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/5">
          <p className="text-sm font-semibold text-white">Transactions</p>
        </div>
        {isLoading ? (
          <div className="divide-y divide-white/5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 px-4 animate-pulse flex items-center">
                <div className="w-full h-4 bg-white/5 rounded" />
              </div>
            ))}
          </div>
        ) : txns.length === 0 ? (
          <div className="py-12 text-center">
            <Zap className="w-8 h-8 text-white/20 mx-auto mb-2" />
            <p className="text-white/40 text-sm">No relay transactions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {txns.map(tx => {
              const cfg = STATUS_CONFIG[tx.status] ?? STATUS_CONFIG.pending;
              const Icon = cfg.icon;
              return (
                <div key={tx.id} className="flex items-center gap-3 px-4 py-3">
                  <Icon className={`w-4 h-4 shrink-0 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-white/70">{truncateHash(tx.txHash)}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-white/30">{tx.chain}</span>
                      {tx.relayNode && <span className="text-[10px] text-white/20">via {tx.relayNode}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {tx.executionTimeMs && <p className="text-xs text-white/50">{tx.executionTimeMs}ms</p>}
                    <p className="text-[10px] text-white/25">{formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}</p>
                  </div>
                  {tx.retryCount > 0 && (
                    <span className="text-[10px] text-orange-400 border border-orange-500/20 bg-orange-500/5 px-1.5 py-0.5 rounded">
                      {tx.retryCount}x
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
