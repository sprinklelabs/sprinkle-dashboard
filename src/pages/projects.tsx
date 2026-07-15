import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, FolderOpen, Trash2, MoreHorizontal, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'paused' | 'archived';
  environment: 'production' | 'staging' | 'development';
  chain: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-[#a8ff3e]/10 text-[#a8ff3e] border-[#a8ff3e]/20',
  paused: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  archived: 'bg-white/5 text-white/40 border-white/10',
};
const ENV_COLORS: Record<string, string> = {
  production: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  staging: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  development: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

export default function ProjectsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: () => api.get('/api/projects'),
  });

  const create = useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      api.post('/api/projects', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      setOpen(false); setName(''); setDesc('');
      toast({ title: 'Project created' });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/api/projects/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); toast({ title: 'Project deleted' }); },
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Projects</h1>
          <p className="text-sm text-white/40 mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold h-8 text-sm">
              <Plus className="w-4 h-4 mr-1" /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#111] border-white/10 text-white">
            <DialogHeader>
              <DialogTitle>Create Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Name</label>
                <Input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="my-awesome-project"
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Description (optional)</label>
                <Input
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="What does this project do?"
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <Button
                onClick={() => create.mutate({ name, ...(desc && { description: desc }) })}
                disabled={!name.trim() || create.isPending}
                className="w-full bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold"
              >
                {create.isPending ? 'Creating...' : 'Create Project'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-[#111] border border-white/5 rounded-xl h-36 animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16">
          <FolderOpen className="w-10 h-10 text-white/20 mx-auto mb-3" />
          <p className="text-white/40 text-sm">No projects yet</p>
          <p className="text-white/20 text-xs mt-1">Create a project to organise your resources</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {projects.map(p => (
            <div key={p.id} className="bg-[#111] border border-white/5 rounded-xl p-4 flex flex-col gap-3 hover:border-white/10 transition-colors">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white text-sm truncate">{p.name}</p>
                  {p.description && (
                    <p className="text-xs text-white/40 mt-0.5 line-clamp-2">{p.description}</p>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="text-white/30 hover:text-white/70 p-1 ml-2 shrink-0">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-[#1a1a1a] border-white/10">
                    <DropdownMenuItem
                      className="text-red-400 cursor-pointer"
                      onClick={() => remove.mutate(p.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[p.status]}`}>
                  {p.status}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${ENV_COLORS[p.environment]}`}>
                  {p.environment}
                </span>
                {p.chain && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-white/40">
                    {p.chain}
                  </span>
                )}
              </div>

              <p className="text-[10px] text-white/25 mt-auto">
                Updated {formatDistanceToNow(new Date(p.updatedAt), { addSuffix: true })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
