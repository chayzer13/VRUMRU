import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  LayoutDashboard,
  BarChart3,
  Car,
  Users,
  Activity as ActivityIcon,
  TrendingUp,
  User,
  Settings,
  LogOut,
  Moon,
  Sun,
  Sparkles,
  Target,
  Menu,
  X,
} from 'lucide-react';

const Layout = () => {
  const { admin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Закрываем сайдбар при смене маршрута
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Блокируем скролл body когда сайдбар открыт на мобильных
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  const getMenuItems = () => {
    const role = admin?.role;
    const allItems: Array<{ path: string; label: string; icon: any; permission: string }> = [
      { path: '/dashboard', label: 'Дашборд', icon: LayoutDashboard, permission: 'dashboard.read' },
      { path: '/analytics', label: 'Аналитика', icon: BarChart3, permission: 'analytics.read' },
      { path: '/advanced-analytics', label: 'Расширенная аналитика', icon: Target, permission: 'advanced-analytics.read' },
      { path: '/personalization', label: 'Персонализация', icon: Sparkles, permission: 'personalization.read' },
      { path: '/cars', label: 'Автомобили', icon: Car, permission: 'cars.read' },
      { path: '/users', label: 'Пользователи', icon: Users, permission: 'users.read' },
      { path: '/activity', label: 'Активность', icon: ActivityIcon, permission: 'activity.read' },
      { path: '/analysis', label: 'Анализ', icon: TrendingUp, permission: 'analytics.read' },
      { path: '/profile', label: 'Профиль', icon: User, permission: 'dashboard.read' },
    ];

    // Права доступа для ролей
    const rolePermissions: Record<string, string[]> = {
      super_admin: ['*'], // Все права
      marketer: ['dashboard.read', 'analytics.read', 'personalization.read', 'personalization.write', 'cars.read', 'cars.write', 'users.read', 'activity.read'],
      analyst: ['dashboard.read', 'analytics.read', 'advanced-analytics.read', 'cars.read', 'users.read', 'activity.read'],
      technician: ['dashboard.read', 'cars.read', 'cars.write', 'users.read', 'users.write', 'activity.read', 'activity.write'],
    };

    const userPermissions = rolePermissions[role || ''] || [];
    const hasAllPermissions = role === 'super_admin';

    const filtered = allItems.filter(item => {
      if (hasAllPermissions) return true;
      return userPermissions.includes(item.permission) || userPermissions.includes('*');
    });

    if (admin?.role === 'super_admin') {
      filtered.push({ path: '/admin', label: 'Админ-панель', icon: Settings, permission: 'admin.read' });
    }

    return filtered;
  };

  const menuItems = getMenuItems();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen transition-colors">
      {/* Мобильный хедер */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <Menu size={24} />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-lime-500 to-lime-600 flex items-center justify-center shadow-md">
            <span className="text-white font-bold text-sm">В</span>
          </div>
          <span className="text-lg font-bold text-gradient">ВРУМ.RU</span>
        </Link>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      {/* Оверлей для мобильного сайдбара */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed lg:sticky top-0 left-0 z-50 lg:z-auto
          w-72 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl shadow-2xl h-screen flex flex-col
          transition-transform duration-300 ease-in-out
          border-r border-gray-200/50 dark:border-gray-700/50 overflow-hidden
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="flex items-center justify-between flex-shrink-0">
            <Link to="/dashboard" className="block flex-1">
              <div className="p-6 border-b border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-lime-50 to-transparent dark:from-lime-900/10 hover:from-lime-100 dark:hover:from-lime-900/20 transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-500 to-lime-600 flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-lg">В</span>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-gradient">ВРУМ.RU</h1>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Аналитика</p>
                  </div>
                </div>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 mr-3 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          <nav className="p-4 flex-1 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`group flex items-center gap-3 px-4 py-3 rounded-xl mb-1 transition-all duration-300 ${
                    active
                      ? 'bg-gradient-to-r from-lime-500 to-lime-600 text-white shadow-lg shadow-lime-500/30 font-semibold'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:translate-x-1'
                  }`}
                >
                  <Icon size={20} className={active ? 'text-white' : 'text-gray-500 dark:text-gray-400 group-hover:text-lime-600 dark:group-hover:text-lime-400'} />
                  <span>{item.label}</span>
                  {active && (
                    <div className="ml-auto w-2 h-2 rounded-full bg-white/80"></div>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t border-gray-200/50 dark:border-gray-700/50 flex-shrink-0 bg-gray-50/50 dark:bg-gray-900/50 sticky bottom-0">
            <button
              onClick={toggleTheme}
              className="hidden lg:flex items-center gap-3 px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 w-full transition-all duration-300 mb-3 shadow-sm hover:shadow-md"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              <span className="font-medium">{theme === 'dark' ? 'Светлая тема' : 'Темная тема'}</span>
            </button>
            <Link to="/profile" className="block mb-3">
              <div className="px-4 py-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-300 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-lime-500 to-lime-600 flex items-center justify-center shadow-md">
                    <User size={20} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{admin?.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">{admin?.email}</p>
                  </div>
                </div>
              </div>
            </Link>
            <button
              onClick={logout}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-all duration-300 font-medium hover:shadow-md"
            >
              <LogOut size={20} />
              <span>Выйти</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in pt-20 lg:pt-8 min-w-0">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;

