import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Plus, Wallet, Copy, ChevronRight, ExternalLink, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface WalletAccount {
  id: string; address: string; type: string; chain: string;
  status: string; balance: string | null; createdAt: string;
}
interface WalletTx {
  id: string; hash: string; type: string; status: string;
  value: string; toAddress: string | null; chain: string; createdAt: string;
}

const STATUS_DOT: Record<string, string> = {
  active: 'bg-[#a8ff3e]', inactive: 'bg-white/20',
};
const TX_STATUS: Record<string, string> = {
  confirmed: 'text-[#a8ff3e]', pending: 'text-yellow-400', failed: 'text-red-400',
};

function truncate(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function WalletsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [chain, setChain] = useState('ethereum');
  const [type, setType] = useState<'embedded' | 'smart'>('embedded');
  const [selected, setSelected] = useState<WalletAccount | null>(null);

  const { data: wallets = [], isLoading } = useQuery<WalletAccount[]>({
    queryKey: ['wallets'],
    queryFn: () => api.get('/api/wallets'),
  });

  const { data: txns = [] } = useQuery<WalletTx[]>({
    queryKey: ['wallet-txns', selected?.id],
    queryFn: () => api.get(`/api/wallets/${selected!.id}/transactions`),
    enabled: !!selected,
  });

  const create = useMutation({
    mutationFn: () => api.post('/api/wallets', { type, chain }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wallets'] });
      setOpen(false);
      toast({ title: 'Wallet created' });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const copyAddr = (addr: string) => {
    navigator.clipboard.writeText(addr);
    toast({ title: 'Address copied' });
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Wallets</h1>
          <p className="text-sm text-white/40 mt-0.5">{wallets.length} wallet{wallets.length !== 1 ? 's' : ''}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
              <Plus className="w-4 h-4 mr-1" /> New Wallet
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#111] border-white/10 text-white">
            <DialogHeader><DialogTitle>Create Wallet</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Type</label>
                <Select value={type} onValueChange={v => setType(v as any)}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="embedded">Embedded</SelectItem>
                    <SelectItem value="smart">Smart</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Chain</label>
                <Select value={chain} onValueChange={setChain}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-white/10">
                    <SelectItem value="ethereum">Ethereum</SelectItem>
                    <SelectItem value="robinhood">Robinhood Chain</SelectItem>
                    <SelectItem value="polygon">Polygon</SelectItem>
                    <SelectItem value="base">Base</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => create.mutate()} disabled={create.isPending}
                className="w-full bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold">
                {create.isPending ? 'Creating...' : 'Create Wallet'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Wallet list */}
        <div className="lg:col-span-1 space-y-2">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-[#111] border border-white/5 rounded-xl h-20 animate-pulse" />
            ))
          ) : wallets.length === 0 ? (
            <div className="bg-[#111] border border-white/5 rounded-xl p-8 text-center">
              <Wallet className="w-8 h-8 text-white/20 mx-auto mb-2" />
              <p className="text-white/40 text-sm">No wallets yet</p>
            </div>
          ) : (
            wallets.map(w => (
              <button
                key={w.id}
                onClick={() => setSelected(w)}
                className={`w-full bg-[#111] border rounded-xl p-3 text-left transition-colors ${
                  selected?.id === w.id ? 'border-[#a8ff3e]/30 bg-[#a8ff3e]/5' : 'border-white/5 hover:border-white/10'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-2 h-2 rounded-full ${STATUS_DOT[w.status]}`} />
                  <span className="text-xs font-medium text-white">{w.type}</span>
                  <span className="text-[10px] text-white/30 ml-auto">{w.chain}</span>
                </div>
                <p className="text-xs font-mono text-white/60">{truncate(w.address)}</p>
                <p className="text-xs text-white/30 mt-1">{w.balance ?? '0.0'} ETH</p>
              </button>
            ))
          )}
        </div>

        {/* Transactions panel */}
        <div className="lg:col-span-2 bg-[#111] border border-white/5 rounded-xl overflow-hidden">
          {!selected ? (
            <div className="h-64 flex items-center justify-center">
              <p className="text-white/30 text-sm">Select a wallet to view transactions</p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-white/5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">{selected.type} wallet</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <p className="text-xs font-mono text-white/40">{truncate(selected.address)}</p>
                      <button onClick={() => copyAddr(selected.address)} className="text-white/20 hover:text-white/50">
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">{selected.balance ?? '0.0'} ETH</p>
                    <p className="text-[10px] text-white/30">{selected.chain}</p>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-white/5">
                {txns.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-white/30 text-sm">No transactions</p>
                  </div>
                ) : txns.map(tx => (
                  <div key={tx.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                      {tx.type === 'transfer' ? <ArrowUpRight className="w-4 h-4 text-white/50" /> : <ArrowDownLeft className="w-4 h-4 text-white/50" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white/80">{tx.type}</p>
                      <p className="text-[10px] font-mono text-white/30">{truncate(tx.hash)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-white">{tx.value} ETH</p>
                      <p className={`text-[10px] ${TX_STATUS[tx.status]}`}>{tx.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
