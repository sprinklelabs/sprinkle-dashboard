import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { CreditCard, Zap, Plus, Copy, ExternalLink, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface BillingBalance {
  credits: number; ethBalance: string | null; paymentAddress: string | null; planName: string;
}
interface CreditEntry {
  id: string; amount: number; type: string; description: string; balance: number; txHash: string | null; createdAt: string;
}
interface UsageBreakdown {
  total: number; byService: { ai: number; wallets: number; relay: number; domains: number };
}

const TYPE_COLORS: Record<string, string> = {
  topup: 'text-[#a8ff3e]', usage: 'text-red-400', refund: 'text-blue-400', bonus: 'text-purple-400',
};

const ROBINHOOD_EXPLORER = 'https://robinhoodchain.blockscout.com/tx/';

export default function BillingPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [creditsAmt, setCreditsAmt] = useState('1000');

  const { data: balance } = useQuery<BillingBalance>({
    queryKey: ['billing-balance'],
    queryFn: () => api.get('/api/billing/balance'),
    refetchInterval: 30000,
  });

  const { data: ledger = [] } = useQuery<CreditEntry[]>({
    queryKey: ['billing-ledger'],
    queryFn: () => api.get('/api/billing/ledger'),
  });

  const { data: usage } = useQuery<UsageBreakdown>({
    queryKey: ['billing-usage'],
    queryFn: () => api.get('/api/billing/usage'),
  });

  const topup = useMutation({
    mutationFn: () => api.post('/api/billing/topup', { credits: Number(creditsAmt), txHash }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billing-balance'] });
      qc.invalidateQueries({ queryKey: ['billing-ledger'] });
      setOpen(false); setTxHash(''); setCreditsAmt('1000');
      toast({ title: `${creditsAmt} credits added` });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const copyAddr = (addr: string) => { navigator.clipboard.writeText(addr); toast({ title: 'Address copied' }); };

  const CREDITS_PER_ETH = 100000;
  const ethNeeded = (Number(creditsAmt) / CREDITS_PER_ETH).toFixed(6);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Billing</h1>
          <p className="text-sm text-white/40 mt-0.5">Credits & usage — pay with ETH on Robinhood Chain</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
              <Plus className="w-4 h-4 mr-1" /> Top Up
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#111] border-white/10 text-white">
            <DialogHeader><DialogTitle>Top Up Credits</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Payment address */}
              <div className="bg-white/5 border border-white/10 rounded-lg p-3 space-y-2">
                <p className="text-xs text-white/50">Send ETH to this address on Robinhood Chain (ID: 4663)</p>
                <div className="flex items-center gap-2">
                  <code className="text-xs text-[#a8ff3e] font-mono flex-1 break-all">
                    {balance?.paymentAddress ?? '0x0000...0000'}
                  </code>
                  {balance?.paymentAddress && (
                    <button onClick={() => copyAddr(balance.paymentAddress!)} className="text-white/30 hover:text-white/60 shrink-0">
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-white/30">Rate: 100,000 credits per ETH</p>
              </div>

              <div>
                <label className="text-xs text-white/50 mb-1 block">Credits to add</label>
                <Input value={creditsAmt} onChange={e => setCreditsAmt(e.target.value)} type="number"
                  className="bg-white/5 border-white/10 text-white" />
                <p className="text-xs text-white/30 mt-1">= {ethNeeded} ETH</p>
              </div>

              <div>
                <label className="text-xs text-white/50 mb-1 block">Transaction hash (from your payment)</label>
                <Input value={txHash} onChange={e => setTxHash(e.target.value)}
                  placeholder="0x..." className="bg-white/5 border-white/10 text-white font-mono text-sm" />
              </div>

              <Button onClick={() => topup.mutate()} disabled={!txHash.trim() || topup.isPending}
                className="w-full bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold">
                {topup.isPending ? 'Processing...' : 'Confirm Top Up'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Balance card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-1 bg-gradient-to-br from-[#a8ff3e]/10 to-transparent border border-[#a8ff3e]/20 rounded-xl p-5">
          <p className="text-xs text-[#a8ff3e]/60 font-medium">Credit Balance</p>
          <p className="text-4xl font-bold text-white mt-2">{balance?.credits.toLocaleString() ?? '—'}</p>
          <p className="text-xs text-white/30 mt-1">credits remaining</p>
          <div className="mt-3 text-xs text-white/40">Plan: <span className="text-white/70 capitalize">{balance?.planName ?? '—'}</span></div>
        </div>

        {/* Usage breakdown */}
        <div className="md:col-span-2 bg-[#111] border border-white/5 rounded-xl p-4">
          <p className="text-xs text-white/40 font-medium mb-3">Usage this month</p>
          <div className="space-y-2">
            {usage && Object.entries(usage.byService).map(([service, amount]) => {
              const pct = usage.total > 0 ? (amount / usage.total) * 100 : 0;
              return (
                <div key={service} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/60 capitalize">{service}</span>
                    <span className="text-white/80">{amount.toLocaleString()} credits</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-[#a8ff3e]/60 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {!usage && <p className="text-white/30 text-xs">Loading...</p>}
          </div>
          {usage && <p className="text-xs text-white/30 mt-3">Total: {usage.total.toLocaleString()} credits</p>}
        </div>
      </div>

      {/* Ledger */}
      <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/5">
          <p className="text-sm font-semibold text-white">Transaction History</p>
        </div>
        {ledger.length === 0 ? (
          <div className="py-12 text-center">
            <CreditCard className="w-8 h-8 text-white/20 mx-auto mb-2" />
            <p className="text-white/40 text-sm">No transactions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {ledger.map(e => (
              <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                <div className={`text-sm font-bold shrink-0 w-12 ${e.amount > 0 ? 'text-[#a8ff3e]' : 'text-red-400'}`}>
                  {e.amount > 0 ? '+' : ''}{e.amount.toLocaleString()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white/80">{e.description}</p>
                  <p className={`text-[10px] ${TYPE_COLORS[e.type]} mt-0.5`}>{e.type}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-white/40">{e.balance.toLocaleString()} cr</p>
                  <p className="text-[10px] text-white/25">{formatDistanceToNow(new Date(e.createdAt), { addSuffix: true })}</p>
                </div>
                {e.txHash && (
                  <a href={`${ROBINHOOD_EXPLORER}${e.txHash}`} target="_blank" rel="noopener noreferrer"
                    className="text-white/20 hover:text-white/50 shrink-0">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
