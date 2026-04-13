import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { User, Car } from '../types';
import { Sparkles, TrendingUp, Users, Target, Star } from 'lucide-react';

interface Recommendation {
  recommendations: Car[];
  preferences: {
    topBrands: string[];
    topModels: string[];
    viewedCars: number;
  };
}

interface Suggestion {
  user: User;
  activityCount: number;
  favoritesCount: number;
}

const Personalization = () => {
  const navigate = useNavigate();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [segmentation, setSegmentation] = useState<any>(null);

  useEffect(() => {
    fetchSuggestions();
    fetchSegmentation();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchRecommendations(selectedUserId);
    }
  }, [selectedUserId]);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Ошибка при загрузке пользователей:', error);
    }
  };

  const fetchRecommendations = async (userId: number) => {
    setLoading(true);
    try {
      const response = await api.get(`/personalization/recommendations/${userId}`);
      setRecommendations(response.data);
    } catch (error: any) {
      console.error('Ошибка при загрузке рекомендаций:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async () => {
    try {
      const response = await api.get('/personalization/suggestions');
      setSuggestions(response.data);
    } catch (error) {
      console.error('Ошибка при загрузке предложений:', error);
    }
  };

  const fetchSegmentation = async () => {
    try {
      const response = await api.get('/personalization/segmentation');
      setSegmentation(response.data);
    } catch (error) {
      console.error('Ошибка при загрузке сегментации:', error);
    }
  };

  const selectedUser = users.find(u => u.id === selectedUserId);

  return (
    <div className="animate-fade-in">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2 sm:gap-3">
          <Sparkles className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-lime-600 dark:text-lime-400" />
          Персонализация
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">Рекомендации и персонализированные предложения для пользователей</p>
      </div>

      {/* Сегментация пользователей */}
      {segmentation && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="card-gradient p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-lime-600 dark:text-lime-400" />
              Сегментация по активности
            </h2>
            <div className="space-y-3">
              {segmentation.activitySegments?.map((segment: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{segment.segment}</span>
                  <span className="text-2xl font-bold text-lime-600 dark:text-lime-400">{segment.user_count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card-gradient p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-lime-600 dark:text-lime-400" />
              Сегментация по ролям
            </h2>
            <div className="space-y-3">
              {segmentation.roleSegments?.map((segment: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{segment.role_segment}</span>
                  <span className="text-2xl font-bold text-lime-600 dark:text-lime-400">{segment.user_count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Выбор пользователя */}
      <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Выберите пользователя для рекомендаций</h2>
        <select
          value={selectedUserId || ''}
          onChange={(e) => setSelectedUserId(e.target.value ? Number(e.target.value) : null)}
          className="input-field max-w-md"
        >
          <option value="">-- Выберите пользователя --</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </select>
      </div>

      {/* Рекомендации */}
      {selectedUserId && (
        <div className="card-gradient p-4 sm:p-6 mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-lime-600 dark:text-lime-400" />
            Рекомендации для {selectedUser?.name}
          </h2>
          
          {loading ? (
            <div className="text-center py-12">Загрузка рекомендаций...</div>
          ) : recommendations ? (
            <>
              {recommendations.preferences && (
                <div className="mb-6 p-4 bg-lime-50 dark:bg-lime-900/20 rounded-xl">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Предпочтения пользователя:</h3>
                  <div className="flex flex-wrap gap-2">
                    {recommendations.preferences.topBrands.length > 0 && (
                      <div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">Марки: </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {recommendations.preferences.topBrands.join(', ')}
                        </span>
                      </div>
                    )}
                    {recommendations.preferences.topModels.length > 0 && (
                      <div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">Модели: </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {recommendations.preferences.topModels.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {recommendations.recommendations.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {recommendations.recommendations.map((car) => (
                    <div key={car.id} className="card p-4 hover:shadow-xl transition-all">
                      <div className="font-bold text-lg text-gray-900 dark:text-gray-100 mb-2">
                        {car.brand} {car.model}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {car.year} год • {car.mileage?.toLocaleString() || 'N/A'} км
                      </div>
                      <div className="text-xl font-bold text-lime-600 dark:text-lime-400 mb-2">
                        {car.price.toLocaleString()} ₽
                      </div>
                      {car.seller_name && car.seller_id && (
                        <button
                          onClick={() => navigate(`/users/${car.seller_id}`)}
                          className="text-xs text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline"
                        >
                          Продавец: {car.seller_name}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  Нет доступных рекомендаций для этого пользователя
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              Выберите пользователя для просмотра рекомендаций
            </div>
          )}
        </div>
      )}

      {/* Активные пользователи */}
      <div className="card-gradient p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lime-600 dark:text-lime-400" />
          Активные пользователи
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Пользователь</th>
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Активность (7 дней)</th>
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">В избранном</th>
              </tr>
            </thead>
            <tbody>
              {suggestions.map((suggestion) => (
                <tr key={suggestion.user.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="py-3 px-4">
                    <button
                      onClick={() => navigate(`/users/${suggestion.user.id}`)}
                      className="text-left hover:opacity-80 transition-opacity"
                    >
                      <div className="font-medium text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline">
                        {suggestion.user.name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{suggestion.user.email}</div>
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-lime-600 dark:text-lime-400">{suggestion.activityCount}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{suggestion.favoritesCount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Personalization;



