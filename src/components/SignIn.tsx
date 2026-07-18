import { useState } from 'react';
import { useWalletAuth } from '../lib/walletAuth';

const GitHubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const WalletIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="2"/>
    <path d="M16 12h2"/>
    <path d="M2 10h20"/>
  </svg>
);

const SpinnerIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
    <circle cx="12" cy="12" r="10" strokeOpacity="0.25"/>
    <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"/>
  </svg>
);

const MetaMaskIcon = () => (
  <svg width="20" height="20" viewBox="0 0 35 33" fill="none">
    <path d="M32.9 1L19.4 10.7l2.4-5.7L32.9 1z" fill="#E17726" stroke="#E17726" strokeWidth=".25" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.1 1l13.4 9.8-2.3-5.8L2.1 1z" fill="#E27625" stroke="#E27625" strokeWidth=".25" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M28.2 23.5l-3.6 5.5 7.7 2.1 2.2-7.5-6.3-.1zM1.5 23.6l2.2 7.5 7.7-2.1-3.6-5.5-6.3.1z" fill="#E27625" stroke="#E27625" strokeWidth=".25" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10.9 14.4l-2.1 3.2 7.5.3-.3-8-5.1 4.5zM24.1 14.4l-5.2-4.6-.2 8.1 7.5-.3-2.1-3.2zM11.4 29l4.5-2.2-3.9-3-0.6 5.2zM19.1 26.8l4.5 2.2-.6-5.2-3.9 3z" fill="#E27625" stroke="#E27625" strokeWidth=".25" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

function isMobile() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function SignIn() {
  const { connect, connecting, error } = useWalletAuth();
  const [walletExpanded, setWalletExpanded] = useState(false);

  const oauthBase = import.meta.env.BASE_URL.replace(/\/$/, '').replace(/\/app$/, '');

  // Deep link: opens current page inside MetaMask's in-app browser
  const metamaskDeepLink = `https://metamask.app.link/dapp/${window.location.host}/app/`;

  const handleWalletConnect = () => {
    // On mobile without injected wallet → redirect to MetaMask in-app browser
    if (isMobile() && !(window as any).ethereum) {
      window.location.href = metamaskDeepLink;
      return;
    }
    connect();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="Sprinkle" width={36} height={36} fetchPriority="high" style={{ width: 36, height: 36, objectFit: 'contain' }} />
          <span className="text-xl font-semibold text-white tracking-tight">Sprinkle</span>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#111111] p-8">
          <div className="text-center mb-8">
            <h1 className="text-xl font-semibold text-white mb-1.5">Create your free account</h1>
            <p className="text-sm text-[#666666]">Join developers building on Sprinkle</p>
          </div>

          {/* GitHub */}
          <div className="flex flex-col gap-3">
            <a
              href={`${oauthBase}/api/auth/github`}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-[#1a1a1a] hover:bg-[#222] border border-[#2a2a2a] hover:border-[#3a3a3a] text-white font-medium text-sm transition-all"
            >
              <GitHubIcon />
              Continue with GitHub
            </a>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[#1f1f1f]" />
            <span className="text-xs text-[#444] font-medium tracking-wider uppercase">or</span>
            <div className="flex-1 h-px bg-[#1f1f1f]" />
          </div>

          {/* Wallet */}
          {!walletExpanded ? (
            <button
              onClick={() => setWalletExpanded(true)}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#1a1a1a] hover:bg-[#222] border border-[#2a2a2a] hover:border-[#a8ff3e]/40 text-[#a8ff3e] font-medium text-sm transition-all"
            >
              <WalletIcon />
              Connect Wallet
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-[#555] text-center">
                Robinhood Chain (chainId 4663) · No gas · No email
              </p>

              {/* Main connect button */}
              <button
                onClick={handleWalletConnect}
                disabled={connecting}
                className="w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#a8ff3e] hover:bg-[#bfff5e] active:bg-[#9aef30] text-black font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {connecting ? (
                  <><SpinnerIcon /> Connecting…</>
                ) : (
                  <><WalletIcon /> Sign with Wallet</>
                )}
              </button>

              {/* Mobile: also show explicit MetaMask deep link */}
              {isMobile() && !(window as any).ethereum && (
                <a
                  href={metamaskDeepLink}
                  className="w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#e8790026] text-[#e87900] font-medium text-sm transition-all"
                >
                  <MetaMaskIcon />
                  Open in MetaMask
                </a>
              )}

              <button
                onClick={() => setWalletExpanded(false)}
                className="text-xs text-[#444] hover:text-[#666] transition-colors text-center"
              >
                ← Back
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <p className="mt-6 text-center text-xs text-[#333] leading-relaxed">
            By signing up, you agree to our{' '}
            <a href="/terms" className="underline hover:text-[#555]">Terms</a>
            {' '}and{' '}
            <a href="/privacy" className="underline hover:text-[#555]">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
