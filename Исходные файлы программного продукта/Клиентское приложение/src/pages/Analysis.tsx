import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { Car, ExternalLink, TrendingUp, Tag } from 'lucide-react';
import { ChartTooltip } from '../components/ChartTooltip';
import { PageHeader } from '../components/PageHeader';
import { InfoCard } from '../components/InfoCard';
import { EmptyState } from '../components/EmptyState';

const Analysis = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusDistribution, setStatusDistribution] = useState<any[]>([]);
  const [topCars, setTopCars] = useState<any[]>([]);
  const [topBrands, setTopBrands] = useState<any[]>([]);
  const [topModels, setTopModels] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError(null);
      
      // Загружаем распределение статусов
      try {
        const carsRes = await api.get('/cars?limit=10000');
        const cars = carsRes.data.cars || [];
        const statusCounts: Record<string, number> = {};
        
        const statusMap: Record<string, string> = {
          'На продаже': 'На продаже',
          'На модерации': 'На модерации',
          'Продано': 'Продано',
          'Архив': 'Архив',
          'available': 'На продаже',
          'sold': 'Продано',
          'reserved': 'На модерации',
        };
        
        cars.forEach((car: any) => {
          const status = car.status || 'Не указан';
          const normalizedStatus = statusMap[status] || status;
          statusCounts[normalizedStatus] = (statusCounts[normalizedStatus] || 0) + 1;
        });
        
        const distribution = Object.entries(statusCounts).map(([name, value]) => ({
          name,
          value
        })).filter(item => item.value > 0);
        
        setStatusDistribution(distribution);
      } catch (carsError) {
        console.error('Ошибка при получении распределения статусов:', carsError);
      }
      
      // Загружаем дополнительную аналитику
      try {
        const [topCarsRes, topBrandsRes, topModelsRes] = await Promise.all([
          api.get('/analytics-detailed/top-cars?limit=10').catch(() => ({ data: [] })),
          api.get('/analytics-detailed/brands').catch(() => ({ data: [] })),
          api.get('/analytics-detailed/models').catch(() => ({ data: [] }))
        ]);
        
        setTopCars(topCarsRes.data || []);
        setTopBrands(topBrandsRes.data || []);
        setTopModels(topModelsRes.data || []);
      } catch (analyticsError) {
        console.error('Ошибка при получении дополнительной аналитики:', analyticsError);
      }
    } catch (error: any) {
      console.error('Ошибка при загрузке данных:', error);
      setError(error.response?.data?.message || error.message || 'Ошибка при загрузке данных');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-6 py-4 rounded-lg inline-block">
          <p className="font-medium">Ошибка загрузки данных</p>
          {error && <p className="text-sm mt-2">{error}</p>}
          <button
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors"
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  const pieData = statusDistribution.filter(item => item.value > 0);
  const COLORS = ['#84cc16', '#fbbf24', '#3b82f6', '#94a3b8', '#ef4444'];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Детальный анализ"
        description="Анализ автомобилей, марок и моделей по популярности и просмотрам"
        icon={TrendingUp}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
        <InfoCard title="Распределение автомобилей по статусам" icon={Car}>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  content={<ChartTooltip formatter={(value: any, name: string) => {
                    const statusMap: Record<string, string> = {
                      'На продаже': 'На продаже',
                      'На модерации': 'На модерации',
                      'Продано': 'Продано',
                      'Архив': 'Архив',
                      'available': 'На продаже',
                      'sold': 'Продано',
                      'reserved': 'На модерации',
                    };
                    return [`${value}`, statusMap[name as string] || name];
                  }} />}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon={Car} title="Нет данных" />
          )}
        </InfoCard>

        <InfoCard title="Популярные марки" icon={Tag}>
          {topBrands.length > 0 ? (
            <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar">
              {topBrands.slice(0, 10).map((brand: any, index: number) => (
                <div key={`brand-${index}-${brand.brand}`} className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl hover:shadow-md transition-all">
                  <div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{brand.brand}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{brand.unique_users} уникальных пользователей</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-lime-600 dark:text-lime-400">{brand.views}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">просмотров</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Tag} title="Нет данных" />
          )}
        </InfoCard>
      </div>

      <InfoCard title="Топ автомобилей по просмотрам" icon={Car} className="mb-6">
        {topCars.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Марка / Модель</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Год</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Цена</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Просмотры</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Уникальные</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Статус</th>
                </tr>
              </thead>
              <tbody>
                {topCars.map((car: any) => (
                  <tr key={car.car_id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        onClick={() => navigate(`/cars/${car.car_id}`)}
                        className="flex items-center gap-2 font-medium text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline transition-colors"
                      >
                        {car.brand} {car.model}
                        <ExternalLink size={14} />
                      </button>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{car.year || '-'}</td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {car.price ? new Intl.NumberFormat('ru-RU').format(car.price) + ' ₽' : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-semibold text-lime-600 dark:text-lime-400">{car.views}</span>
                    </td>
                    <td className="py-3 px-4 text-center text-gray-600 dark:text-gray-400">{car.unique_viewers}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        car.status === 'На продаже'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                          : car.status === 'На модерации'
                          ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                          : car.status === 'Продано'
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}>
                        {car.status || 'Не указан'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Car}
            title="Нет данных"
            description="В базе данных пока нет активности с просмотрами объявлений. Данные появятся после того, как пользователи начнут просматривать автомобили."
          />
        )}
      </InfoCard>

      <InfoCard title="Популярные модели" icon={Tag}>
        {topModels.length > 0 ? (
          <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar">
            {topModels.slice(0, 10).map((model: any, index: number) => (
              <div key={`model-${index}-${model.model}`} className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl hover:shadow-md transition-all">
                <div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">{model.model}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{model.unique_users} уникальных пользователей</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-lime-600 dark:text-lime-400">{model.views}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">просмотров</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Tag} title="Нет данных" />
        )}
      </InfoCard>
    </div>
  );
};

export default Analysis;

