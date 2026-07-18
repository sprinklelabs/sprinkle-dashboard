import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Zap, CheckCircle2, Clock, AlertCircle, Send, ExternalLink,
  Loader2, ChevronDown, ChevronRight, ArrowRight, FileCode2, Box,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface RelayTx {
  id: string; txHash: string | null; status: string; relayNode: string | null;
  toAddress: string | null; value: string; gasSponsored: string | null;
  executionTimeMs: number | null; retryCount: number;
  chain: string; logs: string[]; createdAt: string;
}
interface RelayStats {
  totalTransactions: number; successRate: number; avgExecutionTimeMs: number;
  totalGasSponsored: string; pendingCount: number; runningCount: number;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: React.ElementType }> = {
  completed: { color: 'text-[#a8ff3e]',  bg: 'border-[#a8ff3e]/20',  icon: CheckCircle2 },
  pending:   { color: 'text-yellow-400', bg: 'border-yellow-500/20', icon: Clock },
  running:   { color: 'text-blue-400',   bg: 'border-blue-500/20',   icon: Zap },
  failed:    { color: 'text-red-400',    bg: 'border-red-500/20',    icon: AlertCircle },
};

const EXPLORER = 'https://robinhoodchain.blockscout.com/tx/';

function truncateHash(h: string) {
  return h.length > 16 ? `${h.slice(0, 10)}...${h.slice(-6)}` : h;
}
function truncateAddr(a: string) {
  return a.length > 10 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a;
}

// ── Relay type definitions ────────────────────────────────────────────────────

type RelayType = 'transfer' | 'call' | 'deploy';

const RELAY_TYPES: { id: RelayType; label: string; icon: React.ElementType; tagline: string }[] = [
  { id: 'transfer', icon: ArrowRight,  label: 'ETH Transfer',    tagline: 'Send ETH to any address' },
  { id: 'call',     icon: FileCode2,   label: 'Contract Call',   tagline: 'Call a deployed contract function' },
  { id: 'deploy',   icon: Box,         label: 'Contract Deploy', tagline: 'Deploy a new contract on-chain' },
];

// ── How it works explanation per type ────────────────────────────────────────

const HOW_IT_WORKS: Record<RelayType, { steps: string[]; note?: string }> = {
  transfer: {
    steps: [
      'You provide a destination address and the ETH amount.',
      'Sprinkle\'s backend wallet signs the transaction and pays the gas fee.',
      'The transaction is broadcast to Robinhood Chain and confirmed on-chain.',
      '100 credits are deducted from your balance only after confirmation.',
    ],
    note: 'The ETH value is sent from the Sprinkle relay wallet, not from your wallet.',
  },
  call: {
    steps: [
      'You provide the contract address and ABI-encoded calldata (hex).',
      'Set value to 0 for read/write calls that don\'t require ETH, or a non-zero amount for payable functions.',
      'Sprinkle\'s backend signs and broadcasts the transaction, paying all gas.',
      '100 credits are deducted only after the transaction is confirmed on-chain.',
    ],
    note: 'Encode your function call using ethers.js: iface.encodeFunctionData("transfer", [to, amount])',
  },
  deploy: {
    steps: [
      'Paste the compiled contract bytecode (from your build output or Remix IDE) into the data field.',
      'Constructor arguments must be ABI-encoded and appended to the bytecode.',
      'Sprinkle\'s backend deploys the contract on your behalf, paying all gas.',
      'The new contract address will appear in the transaction logs once confirmed.',
    ],
    note: 'Get bytecode from Remix: Compile tab → copy "Bytecode" → paste the "object" field prefixed with 0x.',
  },
};

// ── Send Dialog ───────────────────────────────────────────────────────────────

function SendDialog() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<RelayType>('transfer');
  const [to, setTo] = useState('');
  const [value, setValue] = useState('0');
  const [data, setData] = useState('');

  const send = useMutation({
    mutationFn: () => api.post('/api/relay/send', {
      type,
      to: type === 'deploy' ? undefined : to,
      value,
      data: data || '0x',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['relay-txns'] });
      qc.invalidateQueries({ queryKey: ['relay-stats'] });
      setOpen(false);
      setTo(''); setValue('0'); setData(''); setType('transfer');
      toast({ title: 'Relay submitted', description: 'Broadcasting to Robinhood Chain...' });
    },
    onError: (e: any) => toast({ title: 'Relay failed', description: e.message, variant: 'destructive' }),
  });

  const hw = HOW_IT_WORKS[type];
  const canSubmit = type === 'deploy' ? !!data && data !== '0x' : !!to;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
          <Send className="w-4 h-4 mr-1" /> Send via Relay
        </Button>
      </DialogTrigger>

      <DialogContent className="bg-[#111] border-white/10 text-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit Relay Transaction</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-1">

          {/* Cost banner */}
          <div className="bg-[#a8ff3e]/5 border border-[#a8ff3e]/15 rounded-lg p-3 text-xs text-white/60">
            <Zap className="w-3.5 h-3.5 text-[#a8ff3e] inline mr-1.5 mb-0.5" />
            Sprinkle pays the ETH gas. You pay <span className="text-white font-semibold">100 credits</span> per transaction, charged on confirmation.
          </div>

          {/* Type selector */}
          <div className="grid grid-cols-3 gap-2">
            {RELAY_TYPES.map(t => {
              const Icon = t.icon;
              const active = type === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setType(t.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all ${
                    active
                      ? 'border-[#a8ff3e]/40 bg-[#a8ff3e]/5 text-white'
                      : 'border-white/8 bg-white/2 text-white/40 hover:border-white/15 hover:text-white/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#a8ff3e]' : ''}`} />
                  <span className="text-[11px] font-semibold leading-tight">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* How it works */}
          <div className="bg-white/3 border border-white/8 rounded-xl p-3.5 space-y-2">
            <p className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">How it works</p>
            <ol className="space-y-1.5">
              {hw.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5 text-xs text-white/55">
                  <span className="shrink-0 w-4 h-4 rounded-full bg-white/8 text-white/40 flex items-center justify-center text-[9px] font-bold mt-0.5">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            {hw.note && (
              <p className="text-[10px] text-white/30 border-t border-white/8 pt-2 mt-2 font-mono">
                {hw.note}
              </p>
            )}
          </div>

          {/* Fields */}
          {type === 'transfer' && (
            <>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Destination address</label>
                <Input value={to} onChange={e => setTo(e.target.value)}
                  placeholder="0x..." className="bg-white/5 border-white/10 text-white font-mono text-sm" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Amount (ETH)</label>
                <Input value={value} onChange={e => setValue(e.target.value)}
                  placeholder="0.01" type="number" min="0" step="0.0001"
                  className="bg-white/5 border-white/10 text-white text-sm" />
              </div>
            </>
          )}

          {type === 'call' && (
            <>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Contract address</label>
                <Input value={to} onChange={e => setTo(e.target.value)}
                  placeholder="0x..." className="bg-white/5 border-white/10 text-white font-mono text-sm" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Value (ETH) — use 0 for non-payable</label>
                <Input value={value} onChange={e => setValue(e.target.value)}
                  placeholder="0" type="number" min="0" step="0.0001"
                  className="bg-white/5 border-white/10 text-white text-sm" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Calldata (ABI-encoded hex)</label>
                <Textarea value={data} onChange={e => setData(e.target.value)}
                  placeholder="0xa9059cbb000000000000000000000000..."
                  rows={3}
                  className="bg-white/5 border-white/10 text-white font-mono text-xs resize-none" />
              </div>
            </>
          )}

          {type === 'deploy' && (
            <div>
              <label className="text-xs text-white/50 mb-1 block">Contract bytecode (hex)</label>
              <Textarea value={data} onChange={e => setData(e.target.value)}
                placeholder="0x608060405234801561001057..."
                rows={5}
                className="bg-white/5 border-white/10 text-white font-mono text-xs resize-none" />
              <p className="text-[10px] text-white/25 mt-1.5">Include constructor args appended after the bytecode.</p>
            </div>
          )}

          <Button
            onClick={() => send.mutate()}
            disabled={send.isPending || !canSubmit}
            className="w-full bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold"
          >
            {send.isPending
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</>
              : `Submit ${RELAY_TYPES.find(t => t.id === type)?.label}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function RelayPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: txns = [], isLoading } = useQuery<RelayTx[]>({
    queryKey: ['relay-txns'],
    queryFn: () => api.get('/api/relay/transactions'),
    refetchInterval: 5000,
  });

  const { data: stats } = useQuery<RelayStats>({
    queryKey: ['relay-stats'],
    queryFn: () => api.get('/api/relay/stats'),
    refetchInterval: 8000,
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Relay</h1>
          <p className="text-sm text-white/40 mt-0.5">Gas-sponsored transaction relay</p>
        </div>
        <SendDialog />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total',        value: stats?.totalTransactions.toLocaleString() ?? '0' },
          { label: 'Success Rate', value: stats ? `${stats.successRate}%` : '100%', accent: true },
          { label: 'Avg Time',     value: stats ? `${Math.round(stats.avgExecutionTimeMs)}ms` : '0ms' },
          { label: 'Pending',      value: ((stats?.pendingCount ?? 0) + (stats?.runningCount ?? 0)).toString() },
        ].map(s => (
          <div key={s.label} className="bg-[#111] border border-white/5 rounded-xl p-4">
            <p className="text-xs text-white/40">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.accent ? 'text-[#a8ff3e]' : 'text-white'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Transactions */}
      <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/5">
          <p className="text-sm font-semibold text-white">Transactions</p>
        </div>

        {isLoading ? (
          <div className="divide-y divide-white/5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 px-4 animate-pulse flex items-center">
                <div className="w-full h-4 bg-white/5 rounded" />
              </div>
            ))}
          </div>
        ) : txns.length === 0 ? (
          <div className="py-12 text-center">
            <Zap className="w-8 h-8 text-white/20 mx-auto mb-2" />
            <p className="text-white/40 text-sm">No relay transactions yet</p>
            <p className="text-white/20 text-xs mt-1">Use "Send via Relay" to submit your first transaction</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {txns.map(tx => {
              const cfg = STATUS_CONFIG[tx.status] ?? STATUS_CONFIG.pending;
              const Icon = cfg.icon;
              const isExpanded = expandedId === tx.id;
              return (
                <div key={tx.id}>
                  <div
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-white/2 transition-colors"
                    onClick={() => setExpandedId(isExpanded ? null : tx.id)}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${cfg.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-mono text-white/70">
                          {tx.txHash ? truncateHash(tx.txHash) : 'pending...'}
                        </p>
                        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 ${cfg.color} ${cfg.bg}`}>
                          {tx.status}
                        </Badge>
                        {tx.retryCount > 0 && (
                          <span className="text-[9px] text-orange-400 border border-orange-500/20 bg-orange-500/5 px-1 py-0.5 rounded">
                            {tx.retryCount}x retry
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-white/30">{tx.chain}</span>
                        {tx.toAddress
                          ? <span className="text-[10px] text-white/20">to {truncateAddr(tx.toAddress)}</span>
                          : <span className="text-[10px] text-white/20 italic">contract deploy</span>}
                        {tx.gasSponsored && <span className="text-[10px] text-white/20">{tx.gasSponsored} ETH gas</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-2">
                      {tx.executionTimeMs != null && (
                        <span className="text-xs text-white/40">{tx.executionTimeMs}ms</span>
                      )}
                      <span className="text-[10px] text-white/25">
                        {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                      </span>
                      {tx.txHash && (
                        <a href={`${EXPLORER}${tx.txHash}`} target="_blank" rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="text-white/20 hover:text-white/50">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {isExpanded
                        ? <ChevronDown className="w-3 h-3 text-white/30" />
                        : <ChevronRight className="w-3 h-3 text-white/30" />}
                    </div>
                  </div>

                  {isExpanded && tx.logs.length > 0 && (
                    <div className="px-4 pb-3 ml-7">
                      <div className="bg-black/40 border border-white/5 rounded-lg p-3 space-y-1">
                        {tx.logs.map((log, i) => (
                          <p key={i} className="text-[10px] font-mono text-white/40">
                            <span className="text-white/20 mr-2">{String(i + 1).padStart(2, '0')}</span>
                            {log}
                          </p>
                        ))}
                      </div>
                    </div>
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
