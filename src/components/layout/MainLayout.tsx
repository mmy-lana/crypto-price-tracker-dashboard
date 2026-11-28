import { useApp } from '../../hooks/useApps';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import FeedNotice from './FeedNotice';
import Markets from '../../views/Markets';
import Watchlist from '../../views/Watchlist';
import CoinDetail from '../../views/CoinDetail';
import Portfolio from '../../views/Portfolio';

export default function MainLayout() {
  const { activeTab, activeCoinId } = useApp();

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent-solid focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <Sidebar />

      <div className="md:pl-60">
        <Topbar />
        <FeedNotice />
        <main id="main-content" className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-8 md:py-8">
          {activeTab === 'markets' && <Markets />}
          {activeTab === 'watchlist' && <Watchlist />}
          {activeTab === 'coin-detail' && activeCoinId && <CoinDetail />}
          {activeTab === 'portfolio' && <Portfolio />}
        </main>
      </div>
    </div>
  );
}
