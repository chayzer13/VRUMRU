import { useEffect, useState } from 'react';
import api from '../api/client';
import { DashboardStats } from '../types';
import { Users, Car, Activity, LayoutDashboard } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { PageHeader } from '../components/PageHeader';
import { InfoCard } from '../components/InfoCard';

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setError(null);
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error: any) {
      console.error('Ошибка при загрузке статистики:', error);
      setError(error.response?.data?.message || error.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (error || !stats) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-6 py-4 rounded-lg inline-block">
          <p className="font-medium">Ошибка загрузки данных</p>
          {error && <p className="text-sm mt-2">{error}</p>}
          <button
            onClick={fetchStats}
            className="mt-4 px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors"
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Дашборд"
        description="Обзор ключевых метрик и показателей системы"
        icon={LayoutDashboard}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <StatCard
          title="Всего пользователей"
          value={stats.totalUsers}
          change={`+${stats.recentUsers} за неделю`}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Всего автомобилей"
          value={stats.totalCars}
          change={`+${stats.recentCars} за неделю`}
          icon={Car}
          color="green"
        />
        <StatCard
          title="На продаже"
          value={stats.availableCars}
          change={stats.totalCars > 0 ? `${Math.round((stats.availableCars / stats.totalCars) * 100)}% от общего` : '0% от общего'}
          icon={Car}
          color="purple"
        />
        <StatCard
          title="Всего активностей"
          value={stats.totalActivity}
          change="За все время"
          icon={Activity}
          color="orange"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <InfoCard title="Быстрый обзор" icon={Activity}>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-900/10 rounded-xl border border-blue-200/50 dark:border-blue-800/50 hover:shadow-md transition-all">
              <span className="text-sm sm:text-base text-gray-700 dark:text-gray-300 font-medium">Новых пользователей за неделю</span>
              <span className="text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.recentUsers || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 sm:p-4 bg-gradient-to-r from-green-50 to-green-100/50 dark:from-green-900/20 dark:to-green-900/10 rounded-xl border border-green-200/50 dark:border-green-800/50 hover:shadow-md transition-all">
              <span className="text-sm sm:text-base text-gray-700 dark:text-gray-300 font-medium">Новых автомобилей за неделю</span>
              <span className="text-xl sm:text-2xl font-bold text-green-600 dark:text-green-400">{stats.recentCars || 0}</span>
            </div>
            <div className="flex items-center justify-between p-3 sm:p-4 bg-gradient-to-r from-lime-50 to-lime-100/50 dark:from-lime-900/20 dark:to-lime-900/10 rounded-xl border border-lime-200/50 dark:border-lime-800/50 hover:shadow-md transition-all">
              <span className="text-sm sm:text-base text-gray-700 dark:text-gray-300 font-medium">Активности за неделю</span>
              <span className="text-xl sm:text-2xl font-bold text-lime-600 dark:text-lime-400">{stats.recentActivity || 0}</span>
            </div>
          </div>
        </InfoCard>

        <InfoCard title="Статусы автомобилей" icon={Car}>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100/50 dark:from-green-900/20 dark:to-green-900/10 rounded-xl border border-green-200/50 dark:border-green-800/50 hover:shadow-md transition-all">
              <span className="text-gray-700 dark:text-gray-300 font-medium">На продаже</span>
              <span className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.availableCars || 0}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-yellow-100/50 dark:from-yellow-900/20 dark:to-yellow-900/10 rounded-xl border border-yellow-200/50 dark:border-yellow-800/50 hover:shadow-md transition-all">
              <span className="text-gray-700 dark:text-gray-300 font-medium">На модерации</span>
              <span className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.moderationCars || 0}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-900/10 rounded-xl border border-blue-200/50 dark:border-blue-800/50 hover:shadow-md transition-all">
              <span className="text-gray-700 dark:text-gray-300 font-medium">Продано</span>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.soldCars || 0}</span>
            </div>
          </div>
        </InfoCard>
      </div>
    </div>
  );
};

export default Dashboard;

