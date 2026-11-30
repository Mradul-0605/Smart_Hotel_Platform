import { Outlet, Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useSelector } from 'react-redux';
import { Bell } from 'lucide-react';
import useLiveSync from '../../hooks/useLiveSync';

const Layout = () => {
  const admin = useSelector((state) => state.auth.admin);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  // Issues 1,3,4,7,13: keeps floors/rooms (room status + dashboard counts),
  // active guests, unread notifications and device state live across every
  // admin page, not just whichever screen happens to be mounted.
  useLiveSync();

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">
            Welcome, {admin?.name || 'Admin'}
          </h1>
          <div className="flex items-center gap-4">
            <Link to="/notifications" className="relative p-2 hover:bg-gray-100 rounded-full transition">
              <Bell size={22} className="text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;