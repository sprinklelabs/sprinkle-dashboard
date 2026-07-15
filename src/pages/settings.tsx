import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useWalletAuth } from '@/lib/walletAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Settings, User, CreditCard, Shield, Copy, CheckCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  id: string;
  walletAddress: string;
  name: string;
  avatarUrl: string | null;
  plan: string;
  creditBalance: number;
}

const PLAN_COLORS: Record<string, string> = {
  free: 'text-white/60', pro: 'text-[#a8ff3e]', team: 'text-blue-400', enterprise: 'text-purple-400',
};

export function SettingsPage() {
  const { user, disconnect } = useWalletAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ['me'],
    queryFn: () => api.get('/me'),
  });

  const updateName = useMutation({
    mutationFn: () => api.patch<UserProfile>('/me', { name }),
    onSuccess: (data) => {
      qc.setQueryData(['me'], data);
      toast({ title: 'Name updated' });
      setName('');
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const displayName = profile?.name ?? user?.name ?? 'Builder';
  const walletAddr = profile?.walletAddress ?? user?.walletAddress ?? '';

  const copyAddr = () => {
    navigator.clipboard.writeText(walletAddr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <p className="text-sm text-white/40 mt-0.5">Manage your account</p>
      </div>

      {/* Profile */}
      <div className="bg-[#111] border border-white/5 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <User className="w-4 h-4 text-white/40" />
          <p className="text-sm font-semibold text-white">Profile</p>
        </div>

        <div className="flex items-center gap-4">
          <Avatar className="w-14 h-14">
            <AvatarFallback className="bg-[#a8ff3e]/20 text-[#a8ff3e] text-xl font-bold">
              {displayName[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-white">{displayName}</p>
            <button
              onClick={copyAddr}
              className="flex items-center gap-1.5 text-xs text-white/40 font-mono mt-0.5 hover:text-white/70 transition-colors"
            >
              {walletAddr.slice(0, 8)}…{walletAddr.slice(-6)}
              {copied ? <CheckCheck className="w-3 h-3 text-[#a8ff3e]" /> : <Copy className="w-3 h-3" />}
            </button>
            <span className={`text-xs font-medium capitalize ${PLAN_COLORS[profile?.plan ?? 'free']}`}>
              {profile?.plan ?? 'free'} plan
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-white/50">Display Name</label>
          <div className="flex gap-2">
            <Input
              placeholder={displayName}
              value={name}
              onChange={e => setName(e.target.value)}
              className="bg-white/5 border-white/10 text-white placeholder:text-white/20"
            />
            <Button
              onClick={() => updateName.mutate()}
              disabled={!name.trim() || updateName.isPending}
              className="bg-[#a8ff3e] text-black hover:bg-[#a8ff3e]/90 font-semibold shrink-0"
            >
              Save
            </Button>
          </div>
        </div>
      </div>

      {/* Plan */}
      <div className="bg-[#111] border border-white/5 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <CreditCard className="w-4 h-4 text-white/40" />
          <p className="text-sm font-semibold text-white">Plan & Credits</p>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white capitalize font-medium">{profile?.plan ?? 'free'} plan</p>
            <p className="text-xs text-white/40 mt-0.5">
              {(profile?.creditBalance ?? 0).toLocaleString()} credits remaining
            </p>
          </div>
          <a href="/app/billing" className="text-xs text-[#a8ff3e] hover:underline">Manage billing →</a>
        </div>
      </div>

      {/* Security */}
      <div className="bg-[#111] border border-white/5 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Shield className="w-4 h-4 text-white/40" />
          <p className="text-sm font-semibold text-white">Security</p>
        </div>
        <p className="text-xs text-white/40 leading-relaxed">
          Your identity is your wallet. Authentication uses cryptographic signatures on Robinhood Chain (chainId 4663) — no passwords, no email, no third parties.
        </p>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#a8ff3e]/5 border border-[#a8ff3e]/10">
          <div className="w-2 h-2 rounded-full bg-[#a8ff3e]" />
          <span className="text-xs text-[#a8ff3e]">Signed in via wallet · Robinhood Chain</span>
        </div>
      </div>

      {/* Disconnect */}
      <div className="bg-red-950/20 border border-red-900/30 rounded-xl p-5">
        <p className="text-sm font-semibold text-red-400 mb-2">Disconnect Wallet</p>
        <p className="text-xs text-red-400/60 mb-4">
          You can reconnect at any time with the same wallet address.
        </p>
        <Button
          variant="outline"
          className="border-red-900/50 text-red-400/80 hover:bg-red-950/40 text-xs"
          onClick={disconnect}
        >
          Disconnect Wallet
        </Button>
      </div>
    </div>
  );
}
