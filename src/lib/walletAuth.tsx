import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { createWalletClient, custom, type WalletClient } from 'viem';
import { api } from './api';

// Robinhood Chain (chainId 4663)
const robinhoodChain = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.mainnet.chain.robinhood.com'] } },
};

export interface AuthUser {
  id: string;
  walletAddress: string;
  name: string;
  avatarUrl?: string | null;
  plan: string;
  creditBalance: number;
  createdAt: string;
}

interface AuthCtx {
  user: AuthUser | null;
  address: string | null;
  loading: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  error: string | null;
}

const Ctx = createContext<AuthCtx | null>(null);

export function WalletAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // On mount, check existing session
  useEffect(() => {
    api.get('/auth/session')
      .then((u: AuthUser) => { setUser(u); setAddress(u.walletAddress); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setConnecting(true);
    try {
      // 1. Check for injected provider
      const eth = (window as any).ethereum;
      if (!eth) {
        setError('No wallet detected. Install MetaMask or a Web3 wallet.');
        return;
      }

      // 2. Request accounts
      const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' });
      if (!accounts.length) { setError('No account selected.'); return; }
      const addr = accounts[0].toLowerCase();

      // 3. Switch / add Robinhood Chain
      try {
        await eth.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: `0x${robinhoodChain.id.toString(16)}` }],
        });
      } catch (switchErr: any) {
        if (switchErr.code === 4902) {
          await eth.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: `0x${robinhoodChain.id.toString(16)}`,
              chainName: robinhoodChain.name,
              nativeCurrency: robinhoodChain.nativeCurrency,
              rpcUrls: robinhoodChain.rpcUrls.default.http,
            }],
          });
        } else {
          throw switchErr;
        }
      }

      // 4. Get nonce from server
      const nonceRes = await api.post('/auth/nonce', { address: addr }) as { message: string; nonce: string };
      const { message } = nonceRes;

      // 5. Sign message (personal_sign)
      const signature: string = await eth.request({
        method: 'personal_sign',
        params: [message, addr],
      });

      // 6. Verify with server → receive session cookie
      const { user: authUser } = await api.post('/auth/verify', { address: addr, signature }) as { user: AuthUser; token: string };
      setUser(authUser);
      setAddress(addr);
    } catch (err: any) {
      const msg = err?.message ?? String(err);
      if (msg.includes('User rejected') || msg.includes('user rejected')) {
        setError('Signature rejected.');
      } else {
        setError(msg.slice(0, 120));
      }
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    await api.post('/auth/logout', {}).catch(() => {});
    setUser(null);
    setAddress(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, address, loading, connecting, connect, disconnect, error }}>
      {children}
    </Ctx.Provider>
  );
}

export function useWalletAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWalletAuth must be used inside WalletAuthProvider');
  return ctx;
}
