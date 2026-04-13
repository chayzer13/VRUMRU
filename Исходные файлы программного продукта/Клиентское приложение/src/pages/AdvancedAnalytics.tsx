import { useEffect, useState } from 'react';
import api from '../api/client';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Target, Clock, BarChart3 } from 'lucide-react';
import { ChartTooltip } from '../components/ChartTooltip';
import { RubleIcon } from '../components/RubleIcon';

const AdvancedAnalytics = () => {
  const [conversion, setConversion] = useState<any>(null);
  const [engagement, setEngagement] = useState<any>(null);
  const [topSelling, setTopSelling] = useState<any[]>([]);
  const [timeAnalysis, setTimeAnalysis] = useState<any[]>([]);
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [conv, eng, top, time, trend] = await Promise.all([
        api.get('/advanced-analytics/conversion').catch(() => ({ data: null })),
        api.get('/advanced-analytics/engagement').catch(() => ({ data: null })),
        api.get('/advanced-analytics/top-selling?limit=10').catch(() => ({ data: [] })),
        api.get('/advanced-analytics/time-analysis').catch(() => ({ data: [] })),
        api.get('/advanced-analytics/trends').catch(() => ({ data: null })),
      ]);
      
      setConversion(conv.data);
      setEngagement(eng.data);
      setTopSelling(top.data || []);
      setTimeAnalysis(time.data || []);
      setTrends(trend.data);
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    } finally {
      setLoading(false);
    }
  };


  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (!conversion && !engagement && (!topSelling || topSelling.length === 0) && (!timeAnalysis || timeAnalysis.length === 0) && !trends) {
    return (
      <div className="animate-fade-in">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2 sm:gap-3">
            <BarChart3 className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-lime-600 dark:text-lime-400 flex-shrink-0" />
            Расширенная аналитика
          </h1>
          <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">Детальный анализ конверсии, вовлеченности и трендов</p>
        </div>
        <div className="card-gradient p-8 sm:p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">Нет данных для отображения</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">Убедитесь, что в системе есть активность пользователей</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2 sm:gap-3">
          <BarChart3 className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-lime-600 dark:text-lime-400 flex-shrink-0" />
          Расширенная аналитика
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">Детальный анализ конверсии, вовлеченности и трендов</p>
      </div>

      {/* Конверсия */}
      {conversion && (
        <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6 flex items-center gap-2">
            <Target className="w-5 h-5 sm:w-6 sm:h-6 text-lime-600 dark:text-lime-400" />
            Конверсия
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-4 sm:mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 sm:p-6 rounded-xl border border-blue-200 dark:border-blue-800">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Просмотры</div>
              <div className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400">{conversion.views.toLocaleString()}</div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 p-4 sm:p-6 rounded-xl border border-green-200 dark:border-green-800">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">В избранное</div>
              <div className="text-2xl sm:text-3xl font-bold text-green-600 dark:text-green-400">{conversion.favorites.toLocaleString()}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Конверсия: {conversion.conversionToFavorites}%
              </div>
            </div>
            <div className="bg-lime-50 dark:bg-lime-900/20 p-4 sm:p-6 rounded-xl border border-lime-200 dark:border-lime-800">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Звонки</div>
              <div className="text-2xl sm:text-3xl font-bold text-lime-600 dark:text-lime-400">{conversion.calls.toLocaleString()}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Конверсия: {conversion.conversionToCalls}%
              </div>
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Общая конверсия (просмотры → звонки)</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{conversion.overallConversion}%</div>
          </div>
        </div>
      )}

      {/* Вовлеченность */}
      {engagement && (
        <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-lime-600 dark:text-lime-400" />
            Вовлеченность пользователей
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10 p-4 rounded-xl">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Уникальных пользователей</div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{engagement.uniqueUsers}</div>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/10 p-4 rounded-xl">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Среднее действий/пользователь</div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">{engagement.avgActionsPerUser}</div>
            </div>
            <div className="bg-gradient-to-br from-lime-50 to-lime-100 dark:from-lime-900/20 dark:to-lime-900/10 p-4 rounded-xl">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Макс. действий</div>
              <div className="text-2xl font-bold text-lime-600 dark:text-lime-400">{engagement.maxActions}</div>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-900/10 p-4 rounded-xl">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Высокая активность</div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{engagement.highActivityUsers}</div>
            </div>
          </div>
        </div>
      )}

      {/* Топ автомобилей */}
      {topSelling.length > 0 && (
        <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
            <RubleIcon size={24} className="text-lime-600 dark:text-lime-400" />
            Топ автомобилей по продажам
          </h2>
          <div className="overflow-x-auto">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={topSelling.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="model" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  tick={{ fill: '#6b7280' }}
                />
                <YAxis tick={{ fill: '#6b7280' }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Bar dataKey="views" fill="#84cc16" name="Просмотры" />
                <Bar dataKey="favorites" fill="#22c55e" name="В избранном" />
                <Bar dataKey="calls" fill="#3b82f6" name="Звонки" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Анализ по времени */}
      {timeAnalysis.length > 0 && (
        <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6 flex items-center gap-2">
            <Clock className="w-6 h-6 text-lime-600 dark:text-lime-400" />
            Активность по времени суток
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeAnalysis}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="hour" tick={{ fill: '#6b7280' }} />
              <YAxis tick={{ fill: '#6b7280' }} />
              <Tooltip 
                content={<ChartTooltip formatter={(value, _name) => ['Количество', `${value} действий`]} />}
              />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#84cc16" strokeWidth={2} name="Активность" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Тренды */}
      {trends && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {trends.activityTrend && trends.activityTrend.length > 0 && (
            <div className="card-gradient p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Тренд активности</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trends.activityTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6b7280' }} />
                  <Tooltip content={<ChartTooltip formatter={(value, _name) => ['Количество действий', `${value}`]} />} />
                  <Line type="monotone" dataKey="count" stroke="#84cc16" strokeWidth={2} name="Активность" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          {trends.usersTrend && trends.usersTrend.length > 0 && (
            <div className="card-gradient p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Тренд новых пользователей</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trends.usersTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6b7280' }} />
                  <Tooltip content={<ChartTooltip formatter={(value, _name) => ['Количество пользователей', `${value}`]} />} />
                  <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} name="Пользователи" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          {trends.carsTrend && trends.carsTrend.length > 0 && (
            <div className="card-gradient p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Тренд новых автомобилей</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trends.carsTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#6b7280' }} />
                  <Tooltip content={<ChartTooltip formatter={(value, _name) => ['Количество автомобилей', `${value}`]} />} />
                  <Line type="monotone" dataKey="count" stroke="#22c55e" strokeWidth={2} name="Автомобили" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdvancedAnalytics;

