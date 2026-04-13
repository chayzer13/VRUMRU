import { useEffect, useState } from 'react';
import api from '../api/client';
import { AnalyticsData } from '../types';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartTooltip } from '../components/ChartTooltip';
import { PageHeader } from '../components/PageHeader';
import { InfoCard } from '../components/InfoCard';
import { EmptyState } from '../components/EmptyState';
import { BarChart3, TrendingUp, Users } from 'lucide-react';

const normalizeAction = (actionText: string) => {
  if (!actionText) return 'Неизвестное действие';
  if (/[а-яё]/i.test(actionText)) return actionText;
  const labels: Record<string, string> = {
    'view_listing': 'Просмотр объявления',
    'add_to_favorites': 'Добавлено в избранное',
    'remove_from_favorites': 'Удалено из избранного',
    'click_call': 'Клик на "Позвонить"',
    'click_message': 'Клик на "Написать"',
    'view_brand': 'Просмотр марки',
    'view_model': 'Просмотр модели',
    'view_year': 'Просмотр года',
    'view_generation': 'Просмотр поколения',
    'view_profile': 'Просмотр профиля',
    'search': 'Поиск',
    'filter': 'Применение фильтра',
  };
  return labels[actionText] || actionText.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
};

const Analytics = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setError(null);
      const response = await api.get('/analytics/overview');
      setData(response.data);
    } catch (error: any) {
      console.error('Ошибка при загрузке аналитики:', error);
      setError(error.response?.data?.message || error.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (error || !data) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-6 py-4 rounded-lg inline-block">
          <p className="font-medium">Ошибка загрузки данных</p>
          {error && <p className="text-sm mt-2">{error}</p>}
          <button
            onClick={fetchAnalytics}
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
        title="Аналитика"
        description="Обзор активности пользователей и популярных действий"
        icon={BarChart3}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
        <InfoCard title="Активность пользователей" icon={TrendingUp}>
          <ResponsiveContainer width="100%" height={300}>
            {data.activityByDay && data.activityByDay.length > 0 ? (
              <LineChart data={data.activityByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
                <XAxis dataKey="date" stroke="#6b7280" className="dark:stroke-gray-400" />
                <YAxis stroke="#6b7280" className="dark:stroke-gray-400" />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Line type="monotone" dataKey="count" stroke="#84cc16" strokeWidth={2} name="Активность" />
              </LineChart>
            ) : (
              <EmptyState icon={TrendingUp} title="Нет данных" />
            )}
          </ResponsiveContainer>
        </InfoCard>

        <InfoCard title="Новые пользователи" icon={Users}>
          <ResponsiveContainer width="100%" height={300}>
            {data.newUsersByDay && data.newUsersByDay.length > 0 ? (
              <BarChart data={data.newUsersByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-600" />
                <XAxis dataKey="date" stroke="#6b7280" className="dark:stroke-gray-400" />
                <YAxis stroke="#6b7280" className="dark:stroke-gray-400" />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Bar dataKey="count" fill="#84cc16" name="Новые пользователи" />
              </BarChart>
            ) : (
              <EmptyState icon={Users} title="Нет данных" />
            )}
          </ResponsiveContainer>
        </InfoCard>
      </div>

      <InfoCard title="Популярные действия" icon={TrendingUp}>
        <div className="space-y-3">
          {data.popularActions && data.popularActions.length > 0 ? (
            data.popularActions.map((action: any, index: number) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl hover:shadow-md transition-all"
              >
                <span className="text-gray-700 dark:text-gray-300 font-medium">
                  {normalizeAction(action.action)}
                </span>
                <span className="text-lg font-bold text-lime-600 dark:text-lime-400">
                  {action.count || 0}
                </span>
              </div>
            ))
          ) : (
            <EmptyState icon={TrendingUp} title="Нет данных" />
          )}
        </div>
      </InfoCard>
    </div>
  );
};

export default Analytics;

