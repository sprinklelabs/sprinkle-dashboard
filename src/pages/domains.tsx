import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Globe, Plus, Search, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface Domain {
  id: string; name: string; status: string; expiresAt: string | null;
  autoRenew: boolean; nameservers: string[]; createdAt: string;
}
interface DomainResult {
  domain: string; available: boolean; price: number | null; currency: string;
}

const STATUS_COLORS: Record<string, string> = {
  active: 'text-[#a8ff3e]', pending: 'text-yellow-400',
  expired: 'text-red-400', transferring: 'text-blue-400',
};

export default function DomainsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<DomainResult[]>([]);

  const { data: domains = [], isLoading } = useQuery<Domain[]>({
    queryKey: ['domains'],
    queryFn: () => api.get('/api/domains'),
  });

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const data = await api.get<DomainResult[]>(`/api/domains/search?q=${encodeURIComponent(query)}`);
      setResults(data);
    } catch (e: any) {
      toast({ title: 'Search failed', description: e.message, variant: 'destructive' });
    } finally {
      setSearching(false);
    }
  };

  const register = useMutation({
    mutationFn: (name: string) => api.post('/api/domains', { name }),
    onSuccess: (d: any) => {
      qc.invalidateQueries({ queryKey: ['domains'] });
      setOpen(false);
      setResults([]);
      setQuery('');
      toast({ title: `Domain ${d.name} registered` });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/api/domains/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['domains'] }); toast({ title: 'Domain removed' }); },
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Domains</h1>
          <p className="text-sm text-white/40 mt-0.5">{domains.length} registered</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
              <Plus className="w-4 h-4 mr-1" /> Register
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#111] border-white/10 text-white max-w-lg">
            <DialogHeader><DialogTitle>Register a Domain</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="flex gap-2">
                <Input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && search()}
                  placeholder="myproject"
                  className="bg-white/5 border-white/10 text-white"
                />
                <Button onClick={search} disabled={searching || !query.trim()}
                  className="bg-white/10 hover:bg-white/15 text-white border-white/10 shrink-0">
                  <Search className="w-4 h-4" />
                </Button>
              </div>
              {results.length > 0 && (
                <div className="space-y-1.5 max-h-80 overflow-y-auto">
                  {results.map(r => (
                    <div key={r.domain} className="flex items-center gap-3 p-2.5 rounded-lg bg-white/5">
                      <div className={`w-4 h-4 shrink-0 ${r.available ? 'text-[#a8ff3e]' : 'text-red-400'}`}>
                        {r.available ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </div>
                      <span className="flex-1 text-sm font-mono text-white">{r.domain}</span>
                      {r.price != null && (
                        <span className="text-xs text-white/40">
                          {r.currency === 'USD' ? `${r.price.toFixed(2)}` : `${r.price} ${r.currency}`}/yr
                        </span>
                      )}
                      {r.available && (
                        <span className="h-7 px-2.5 flex items-center text-xs font-semibold rounded-md bg-white/5 text-white/30 border border-white/10 select-none cursor-default">
                          Coming Soon
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-[#111] border border-white/5 rounded-xl h-16 animate-pulse" />
          ))}
        </div>
      ) : domains.length === 0 ? (
        <div className="bg-[#111] border border-white/5 rounded-xl p-16 text-center">
          <Globe className="w-10 h-10 text-white/20 mx-auto mb-3" />
          <p className="text-white/40 text-sm">No domains registered</p>
          <p className="text-white/20 text-xs mt-1">Register your first domain to get started</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
          <div className="divide-y divide-white/5">
            {domains.map(d => (
              <div key={d.id} className="flex items-center gap-4 px-4 py-3">
                <Globe className="w-4 h-4 text-white/30 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{d.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] ${STATUS_COLORS[d.status]}`}>{d.status}</span>
                    {d.expiresAt && (
                      <span className="text-[10px] text-white/25">
                        expires {new Date(d.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                    {d.autoRenew && <span className="text-[10px] text-white/25">auto-renew</span>}
                  </div>
                </div>
                <button onClick={() => remove.mutate(d.id)} className="text-white/20 hover:text-red-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
