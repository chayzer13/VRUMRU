import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Activity } from '../types';
import { 
  Clock, 
  User, 
  Activity as ActivityIcon, 
  ExternalLink, 
  Filter, 
  X, 
  Eye, 
  Heart, 
  Phone, 
  MessageSquare, 
  Search, 
  Car, 
  Tag, 
  Calendar as CalendarIcon,
  Layers,
  UserCircle
} from 'lucide-react';

const ActivityPage = () => {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    action_type: '',
    user_id: '',
    entity_type: '',
    date_from: '',
    date_to: '',
  });
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetchActivities();
  }, [filters]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Ошибка при загрузке пользователей:', error);
    }
  };

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const params: any = {};
      
      if (filters.action_type) params.action_type = filters.action_type;
      if (filters.user_id) params.userId = filters.user_id;
      if (filters.entity_type) params.entity_type = filters.entity_type;
      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;

      const response = await api.get('/activity', { params });
      setActivities(response.data.activities);
    } catch (error) {
      console.error('Ошибка при загрузке активности:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      action_type: '',
      user_id: '',
      entity_type: '',
      date_from: '',
      date_to: '',
    });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  const getActionTypeLabel = (type?: string) => {
    const labels: Record<string, string> = {
      view_listing: 'Просмотр объявления',
      add_to_favorites: 'Добавлено в избранное',
      remove_from_favorites: 'Удалено из избранного',
      click_call: 'Клик на "Позвонить"',
      click_message: 'Клик на "Написать"',
      view_brand: 'Просмотр марки',
      view_model: 'Просмотр модели',
      view_year: 'Просмотр года',
      view_generation: 'Просмотр поколения',
      view_profile: 'Просмотр профиля',
      search: 'Поиск',
      filter: 'Применение фильтра',
      other: 'Другое',
    };
    return labels[type || 'other'] || type || 'Другое';
  };

  const getActionIcon = (type?: string) => {
    const iconMap: Record<string, any> = {
      view_listing: Eye,
      add_to_favorites: Heart,
      remove_from_favorites: Heart,
      click_call: Phone,
      click_message: MessageSquare,
      view_brand: Tag,
      view_model: Car,
      view_year: CalendarIcon,
      view_generation: Layers,
      view_profile: UserCircle,
      search: Search,
      filter: Filter,
      other: ActivityIcon,
    };
    return iconMap[type || 'other'] || ActivityIcon;
  };

  const getActionIconColor = (type?: string) => {
    const colorMap: Record<string, string> = {
      view_listing: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      add_to_favorites: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
      remove_from_favorites: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      click_call: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
      click_message: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      view_brand: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      view_model: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
      view_year: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400',
      view_generation: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
      view_profile: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400',
      search: 'bg-lime-100 dark:bg-lime-900/30 text-lime-600 dark:text-lime-400',
      filter: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400',
      other: 'bg-lime-100 dark:bg-lime-900/30 text-lime-600 dark:text-lime-400',
    };
    return colorMap[type || 'other'] || 'bg-lime-100 dark:bg-lime-900/30 text-lime-600 dark:text-lime-400';
  };

  const translateAction = (action?: string, actionType?: string) => {
    if (!action && !actionType) return 'Другое';
    
    // Если action уже на русском, используем его
    if (action && /[а-яё]/i.test(action)) {
      return action;
    }
    
    // Переводим по action_type
    if (actionType) {
      return getActionTypeLabel(actionType);
    }
    
    // Пытаемся перевести английские значения
    const englishTranslations: Record<string, string> = {
      'View listing': 'Просмотр объявления',
      'Add to favorites': 'Добавлено в избранное',
      'Remove from favorites': 'Удалено из избранного',
      'Click call': 'Клик на "Позвонить"',
      'Click message': 'Клик на "Написать"',
      'View brand': 'Просмотр марки',
      'View model': 'Просмотр модели',
      'View year': 'Просмотр года',
      'View generation': 'Просмотр поколения',
      'View profile': 'Просмотр профиля',
      'Search': 'Поиск',
      'Filter': 'Применение фильтра',
      'Other': 'Другое',
    };
    
    if (action && englishTranslations[action]) {
      return englishTranslations[action];
    }
    
    return action || 'Другое';
  };

  return (
    <div>
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-1 sm:mb-2">Активность пользователей</h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">История действий пользователей на платформе</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${
                showFilters || hasActiveFilters
                  ? 'bg-lime-600 dark:bg-lime-500 text-white border-lime-600 dark:border-lime-500'
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
              }`}
            >
              <Filter size={20} />
              Фильтры
              {hasActiveFilters && (
                <span className="bg-white dark:bg-gray-800 text-lime-600 dark:text-lime-400 rounded-full px-2 py-0.5 text-xs font-bold">
                  {Object.values(filters).filter(v => v !== '').length}
                </span>
              )}
            </button>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <X size={20} />
                Сбросить
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 sm:p-6 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Тип действия</label>
                <select
                  value={filters.action_type}
                  onChange={(e) => setFilters({ ...filters, action_type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все действия</option>
                  <option value="view_listing">Просмотр объявления</option>
                  <option value="add_to_favorites">Добавлено в избранное</option>
                  <option value="remove_from_favorites">Удалено из избранного</option>
                  <option value="click_call">Клик на "Позвонить"</option>
                  <option value="click_message">Клик на "Написать"</option>
                  <option value="view_brand">Просмотр марки</option>
                  <option value="view_model">Просмотр модели</option>
                  <option value="view_year">Просмотр года</option>
                  <option value="view_generation">Просмотр поколения</option>
                  <option value="view_profile">Просмотр профиля</option>
                  <option value="search">Поиск</option>
                  <option value="filter">Применение фильтра</option>
                  <option value="other">Другое</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Пользователь</label>
                <select
                  value={filters.user_id}
                  onChange={(e) => setFilters({ ...filters, user_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все пользователи</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Тип сущности</label>
                <select
                  value={filters.entity_type}
                  onChange={(e) => setFilters({ ...filters, entity_type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все типы</option>
                  <option value="car">Автомобиль</option>
                  <option value="brand">Марка</option>
                  <option value="model">Модель</option>
                  <option value="user">Пользователь</option>
                  <option value="year">Год</option>
                  <option value="generation">Поколение</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Дата от</label>
                <input
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Дата до</label>
                <input
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center gap-2">
            <ActivityIcon className="text-lime-600 dark:text-lime-400" size={24} />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">История активности</h2>
          </div>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {activities.length === 0 ? (
            <div className="p-12 text-center text-gray-500 dark:text-gray-400">
              <ActivityIcon size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
              <p>Активность отсутствует</p>
            </div>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} className="p-4 sm:p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {(() => {
                        const ActionIcon = getActionIcon(activity.action_type);
                        const iconColor = getActionIconColor(activity.action_type);
                        return (
                          <div className={`p-2 rounded-lg ${iconColor}`}>
                            <ActionIcon size={20} />
                          </div>
                        );
                      })()}
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-100">
                          {translateAction(activity.action, activity.action_type)}
                        </h3>
                        {activity.action_type && (
                          <span className="text-xs px-2 py-1 bg-lime-100 dark:bg-lime-900/30 text-lime-700 dark:text-lime-400 rounded-full mr-2">
                            {getActionTypeLabel(activity.action_type)}
                          </span>
                        )}
                        {activity.user_name && activity.user_id && (
                          <div className="flex items-center gap-2 mt-1">
                            <button
                              onClick={() => navigate(`/users/${activity.user_id}`)}
                              className="flex items-center gap-2 text-sm text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline"
                            >
                              <User size={14} />
                              <span>{activity.user_name}</span>
                              {activity.user_email && (
                                <span className="text-gray-400 dark:text-gray-500">({activity.user_email})</span>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    {activity.details && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 ml-12 mb-2">{activity.details}</p>
                    )}
                    {activity.metadata && (() => {
                      try {
                        const metadata = typeof activity.metadata === 'string' ? JSON.parse(activity.metadata) : activity.metadata;
                        const metadataLabels: Record<string, string> = {
                          'brand': 'Марка',
                          'model': 'Модель',
                          'year': 'Год',
                          'generation': 'Поколение',
                          'fuel_type': 'Тип топлива',
                          'transmission': 'КПП',
                          'drive_type': 'Привод',
                          'body_type': 'Тип кузова',
                          'color': 'Цвет',
                          'price_min': 'Цена от',
                          'price_max': 'Цена до',
                          'price': 'Цена',
                          'mileage': 'Пробег',
                          'engine_volume': 'Объем двигателя',
                          'engine_power': 'Мощность',
                          'filter': 'Фильтр',
                          'value': 'Значение',
                          'query': 'Запрос',
                        };
                        
                        // Перевод значений для некоторых полей
                        const valueTranslations: Record<string, Record<string, string>> = {
                          'fuel_type': {
                            'gasoline': 'Бензин',
                            'diesel': 'Дизель',
                            'hybrid': 'Гибрид',
                            'electric': 'Электрический',
                            'Бензин': 'Бензин',
                            'Дизель': 'Дизель',
                            'Гибрид': 'Гибрид',
                            'Электрический': 'Электрический',
                          },
                          'transmission': {
                            'automatic': 'Автомат',
                            'manual': 'Механика',
                            'robot': 'Робот',
                            'cvt': 'Вариатор',
                            'Автомат': 'Автомат',
                            'Механика': 'Механика',
                            'Робот': 'Робот',
                            'Вариатор': 'Вариатор',
                          },
                          'drive_type': {
                            'front': 'Передний',
                            'rear': 'Задний',
                            'all': 'Полный',
                            'Передний': 'Передний',
                            'Задний': 'Задний',
                            'Полный': 'Полный',
                          },
                        };
                        
                        return (
                          <div className="ml-12 mb-2 space-y-1">
                            {Object.entries(metadata).map(([key, value]) => {
                              const label = metadataLabels[key] || key;
                              let displayValue = String(value);
                              
                              // Переводим значения для определенных полей
                              if (valueTranslations[key] && valueTranslations[key][displayValue]) {
                                displayValue = valueTranslations[key][displayValue];
                              }
                              
                              return (
                                <p key={key} className="text-xs text-gray-500 dark:text-gray-500">
                                  <span className="font-medium">{label}:</span> {displayValue}
                                </p>
                              );
                            })}
                          </div>
                        );
                      } catch (e) {
                        return null;
                      }
                    })()}
                    {activity.entity_type && activity.entity_id && (() => {
                      const entityTypeLabels: Record<string, string> = {
                        'car': 'Автомобиль',
                        'brand': 'Марка',
                        'model': 'Модель',
                        'user': 'Пользователь',
                        'year': 'Год',
                        'generation': 'Поколение',
                      };
                      const entityLabel = entityTypeLabels[activity.entity_type] || activity.entity_type;
                      
                      // Если это автомобиль, делаем ссылку
                      if (activity.entity_type === 'car') {
                        return (
                          <div className="flex items-center gap-2 ml-12 mb-2">
                            <span className="text-xs text-gray-500 dark:text-gray-500">
                              {entityLabel}:
                            </span>
                            <button
                              onClick={() => navigate(`/cars/${activity.entity_id}`)}
                              className="flex items-center gap-1 text-xs text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline"
                            >
                              ID {activity.entity_id}
                              <ExternalLink size={12} />
                            </button>
                          </div>
                        );
                      }
                      
                      // Если это пользователь, делаем ссылку
                      if (activity.entity_type === 'user') {
                        return (
                          <div className="flex items-center gap-2 ml-12 mb-2">
                            <span className="text-xs text-gray-500 dark:text-gray-500">
                              {entityLabel}:
                            </span>
                            <button
                              onClick={() => navigate(`/users/${activity.entity_id}`)}
                              className="flex items-center gap-1 text-xs text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline"
                            >
                              ID {activity.entity_id}
                              <ExternalLink size={12} />
                            </button>
                          </div>
                        );
                      }
                      
                      return (
                        <p className="text-xs text-gray-500 dark:text-gray-500 ml-12 mb-2">
                          {entityLabel}: ID {activity.entity_id}
                        </p>
                      );
                    })()}
                    <div className="flex items-center gap-4 ml-12 text-xs text-gray-400 dark:text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span>{new Date(activity.created_at).toLocaleString('ru-RU')}</span>
                      </div>
                      {activity.ip_address && (
                        <span>IP: {activity.ip_address}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityPage;

