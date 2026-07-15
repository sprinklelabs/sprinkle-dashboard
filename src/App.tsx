import { useWalletAuth } from './lib/walletAuth';
import { SignIn } from './components/SignIn';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Route, Switch } from 'wouter';
import OverviewPage from './pages/overview';
import ProjectsPage from './pages/projects';
import AiPage from './pages/ai';
import WalletsPage from './pages/wallets';
import RelayPage from './pages/relay';
import DomainsPage from './pages/domains';
import KeysPage from './pages/keys';
import AnalyticsPage from './pages/analytics';
import BillingPage from './pages/billing';
import { SettingsPage } from './pages/settings';

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-9 h-9 rounded-lg bg-[#a8ff3e] flex items-center justify-center text-black font-bold text-base animate-pulse">S</div>
        <p className="text-[#444] text-sm">Loading…</p>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading } = useWalletAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <SignIn />;

  return (
    <DashboardLayout>
      <Switch>
        <Route path="/app" component={OverviewPage} />
        <Route path="/app/projects" component={ProjectsPage} />
        <Route path="/app/ai" component={AiPage} />
        <Route path="/app/wallets" component={WalletsPage} />
        <Route path="/app/relay" component={RelayPage} />
        <Route path="/app/domains" component={DomainsPage} />
        <Route path="/app/keys" component={KeysPage} />
        <Route path="/app/analytics" component={AnalyticsPage} />
        <Route path="/app/billing" component={BillingPage} />
        <Route path="/app/settings" component={SettingsPage} />
        <Route component={OverviewPage} />
      </Switch>
    </DashboardLayout>
  );
}
