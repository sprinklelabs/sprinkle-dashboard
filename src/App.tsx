import { useWalletAuth } from './lib/walletAuth';
import { SignIn } from './components/SignIn';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Route, Switch } from 'wouter';
import OverviewPage from './pages/overview';
import ProjectsPage from './pages/projects';
import ProjectDetailPage from './pages/project-detail';
import AiPage from './pages/ai';
import WalletsPage from './pages/wallets';
import RelayPage from './pages/relay';
import DomainsPage from './pages/domains';
import KeysPage from './pages/keys';
import AnalyticsPage from './pages/analytics';
import BillingPage from './pages/billing';
import TasksPage from './pages/tasks';
import FilesPage from './pages/files';
import ComputePage from './pages/compute';
import { SettingsPage } from './pages/settings';

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="Sprinkle" width={44} height={44} className="animate-pulse" style={{ objectFit: 'contain' }} />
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
        <Route path="/app/projects/:id" component={ProjectDetailPage} />
        <Route path="/app/ai" component={AiPage} />
        <Route path="/app/wallets" component={WalletsPage} />
        <Route path="/app/relay" component={RelayPage} />
        <Route path="/app/domains" component={DomainsPage} />
        <Route path="/app/keys" component={KeysPage} />
        <Route path="/app/analytics" component={AnalyticsPage} />
        <Route path="/app/billing" component={BillingPage} />
        <Route path="/app/tasks" component={TasksPage} />
        <Route path="/app/files" component={FilesPage} />
        <Route path="/app/compute" component={ComputePage} />
        <Route path="/app/settings" component={SettingsPage} />
        <Route component={OverviewPage} />
      </Switch>
    </DashboardLayout>
  );
}
