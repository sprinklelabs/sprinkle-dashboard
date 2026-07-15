import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Key, Copy, Trash2, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface ApiKey {
  id: string; name: string; prefix: string; environment: string;
  permissions: string[]; lastUsedAt: string | null; createdAt: string;
}
interface ApiKeyCreated extends ApiKey { key: string; }

const ENV_COLORS: Record<string, string> = {
  live: 'bg-[#a8ff3e]/10 text-[#a8ff3e] border-[#a8ff3e]/20',
  development: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

export default function KeysPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [env, setEnv] = useState<'live' | 'development'>('development');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);

  const { data: keys = [], isLoading } = useQuery<ApiKey[]>({
    queryKey: ['api-keys'],
    queryFn: () => api.get('/api/keys'),
  });

  const create = useMutation({
    mutationFn: () => api.post<ApiKeyCreated>('/api/keys', { name, environment: env }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      setCreatedKey(data.key);
      setName(''); 
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/api/keys/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['api-keys'] }); toast({ title: 'Key deleted' }); },
  });

  const rotate = useMutation({
    mutationFn: (id: string) => api.post<ApiKeyCreated>(`/api/keys/${id}/rotate`, {}),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      setCreatedKey(data.key);
      setShowKey(true);
      setOpen(true);
      toast({ title: 'Key rotated — save it now' });
    },
  });

  const copyKey = (k: string) => { navigator.clipboard.writeText(k); toast({ title: 'Key copied' }); };

  const handleClose = (v: boolean) => {
    if (!v) { setCreatedKey(null); setShowKey(false); }
    setOpen(v);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">API Keys</h1>
          <p className="text-sm text-white/40 mt-0.5">{keys.length} key{keys.length !== 1 ? 's' : ''}</p>
        </div>
        <Dialog open={open} onOpenChange={handleClose}>
          <DialogTrigger asChild>
            <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
              <Plus className="w-4 h-4 mr-1" /> New Key
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#111] border-white/10 text-white">
            <DialogHeader><DialogTitle>{createdKey ? 'Save Your Key' : 'Create API Key'}</DialogTitle></DialogHeader>
            {createdKey ? (
              <div className="space-y-4 mt-2">
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 text-xs text-yellow-400">
                  ⚠️ This key will only be shown once. Copy it now.
                </div>
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg p-3">
                  <code className="text-xs text-white/80 flex-1 break-all">
                    {showKey ? createdKey : '••••••••••••••••••••'}
                  </code>
                  <button onClick={() => setShowKey(v => !v)} className="text-white/30 hover:text-white/60 shrink-0">
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button onClick={() => copyKey(createdKey)} className="text-white/30 hover:text-white/60 shrink-0">
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <Button onClick={() => handleClose(false)} className="w-full bg-white/10 hover:bg-white/15 text-white">
                  Done
                </Button>
              </div>
            ) : (
              <div className="space-y-3 mt-2">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Name</label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="My API Key"
                    className="bg-white/5 border-white/10 text-white" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Environment</label>
                  <Select value={env} onValueChange={v => setEnv(v as any)}>
                    <SelectTrigger className="bg-white/5 border-white/10 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1a1a] border-white/10">
                      <SelectItem value="development">Development</SelectItem>
                      <SelectItem value="live">Live</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => create.mutate()} disabled={!name.trim() || create.isPending}
                  className="w-full bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold">
                  {create.isPending ? 'Creating...' : 'Create Key'}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-[#111] border border-white/5 rounded-xl h-16 animate-pulse" />
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="bg-[#111] border border-white/5 rounded-xl p-16 text-center">
          <Key className="w-10 h-10 text-white/20 mx-auto mb-3" />
          <p className="text-white/40 text-sm">No API keys yet</p>
        </div>
      ) : (
        <div className="bg-[#111] border border-white/5 rounded-xl overflow-hidden">
          <div className="divide-y divide-white/5">
            {keys.map(k => (
              <div key={k.id} className="flex items-center gap-3 px-4 py-3">
                <Key className="w-4 h-4 text-white/30 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-white">{k.name}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${ENV_COLORS[k.environment]}`}>
                      {k.environment}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-white/30 mt-0.5">{k.prefix}••••</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] text-white/25">
                    {k.lastUsedAt ? `Used ${formatDistanceToNow(new Date(k.lastUsedAt), { addSuffix: true })}` : 'Never used'}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => rotate.mutate(k.id)} className="text-white/20 hover:text-white/60 p-1 transition-colors" title="Rotate">
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => remove.mutate(k.id)} className="text-white/20 hover:text-red-400 p-1 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
