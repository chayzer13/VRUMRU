import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { User, Car, Activity } from '../types';
import { ArrowLeft, Mail, Phone, Calendar, Activity as ActivityIcon, Car as CarIcon, Eye, Heart, PhoneCall, User as UserIcon, Clock } from 'lucide-react';

const UserProfile = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalActivity: 0,
    views: 0,
    favorites: 0,
    calls: 0,
    lastActivity: null as string | null,
  });

  useEffect(() => {
    if (id) {
      fetchUserData();
    }
  }, [id]);

  const fetchUserData = async () => {
    try {
      const [userRes, carsRes, activitiesRes] = await Promise.all([
        api.get(`/users/${id}`),
        api.get(`/cars?seller_id=${id}`),
        api.get(`/activity?user_id=${id}&limit=100`),
      ]);

      setUser(userRes.data);
      setCars(carsRes.data.cars || []);
      const allActivities = activitiesRes.data.activities || [];
      setActivities(allActivities.slice(0, 20));
      
      // Подсчет статистики
      const views = allActivities.filter((a: Activity) => a.action_type === 'view_listing').length;
      const favorites = allActivities.filter((a: Activity) => a.action_type === 'add_to_favorites').length;
      const calls = allActivities.filter((a: Activity) => a.action_type === 'click_call').length;
      const lastActivity = allActivities.length > 0 ? allActivities[0].created_at : null;
      
      setStats({
        totalActivity: allActivities.length,
        views,
        favorites,
        calls,
        lastActivity,
      });
    } catch (error) {
      console.error('Ошибка при загрузке данных пользователя:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role: string) => {
    const roleMap: Record<string, string> = {
      buyer: 'Покупатель',
      private_seller: 'Частный продавец',
      dealership: 'Автодилер',
      car_dealership: 'Автодилер',
    };
    return roleMap[role] || role;
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 dark:text-gray-400">Пользователь не найден</p>
        <button
          onClick={() => navigate('/users')}
          className="mt-4 px-4 py-2 bg-lime-600 text-white rounded-lg hover:bg-lime-700"
        >
          Вернуться к списку
        </button>
      </div>
    );
  }

  let roles: string[] = ['buyer'];
  try {
    roles = typeof user.roles === 'string' ? JSON.parse(user.roles) : user.roles;
  } catch (e) {
    // Если не удалось распарсить, используем значение по умолчанию
  }

  return (
    <div className="animate-fade-in">
      <button
        onClick={() => navigate('/users')}
        className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
      >
        <ArrowLeft size={20} />
        Назад к списку пользователей
      </button>

      <div className="card-gradient p-4 sm:p-6 lg:p-8 mb-4 sm:mb-6 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* Аватар */}
          <div className="relative flex-shrink-0">
            {user.avatar_url ? (
              <img
                src={`${user.avatar_url}`}
                alt={user.name}
                className="w-28 h-28 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-xl ring-4 ring-lime-500/20 dark:ring-lime-400/20"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                  (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div className={`w-28 h-28 rounded-2xl bg-gradient-to-br from-lime-500 via-green-500 to-emerald-600 dark:from-lime-600 dark:via-green-600 dark:to-emerald-700 flex items-center justify-center border-4 border-white dark:border-gray-800 shadow-xl ring-4 ring-lime-500/20 dark:ring-lime-400/20 ${user.avatar_url ? 'hidden' : ''}`}>
              <UserIcon className="w-14 h-14 text-white" />
            </div>
          </div>

          {/* Основная информация */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div className="flex-1">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 sm:mb-3 bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
                  {user.name}
                </h1>
                
                {/* Контактная информация в карточках */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Email</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{user.email}</p>
                    </div>
                  </div>

                  {user.phone && (
                    <div className="flex items-center gap-3 p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
                      <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                        <Phone className="w-5 h-5 text-green-600 dark:text-green-400" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Телефон</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.phone}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                      <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Регистрация</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {new Date(user.created_at).toLocaleDateString('ru-RU')}
                      </p>
                    </div>
                  </div>

                  {stats.lastActivity && (
                    <div className="flex items-center gap-3 p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
                      <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                        <ActivityIcon className="w-5 h-5 text-orange-600 dark:text-orange-400" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Последняя активность</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {new Date(stats.lastActivity).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Статус и роли */}
              <div className="flex flex-col gap-3 md:items-end">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 text-center md:text-right">Статус</p>
                  <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold shadow-md ${
                    user.status === 'Активен' || user.status === 'active'
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
                      : 'bg-gradient-to-r from-red-500 to-rose-600 text-white'
                  }`}>
                    {user.status === 'active' ? 'Активен' : user.status === 'inactive' ? 'Заблокирован' : user.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 text-center md:text-right">Роли</p>
                  <div className="flex flex-wrap gap-2 justify-end">
                    {Array.isArray(roles) && roles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-lime-500 to-green-600 text-white shadow-md"
                      >
                        {getRoleLabel(role)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Статистика активности */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-gray-200 dark:border-gray-700">
          <div className="relative overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 p-4 sm:p-5 rounded-xl sm:rounded-2xl shadow-lg transform hover:scale-105 transition-transform duration-200">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <ActivityIcon className="text-white" size={22} />
                </div>
                <span className="text-sm font-medium text-white/90">Всего действий</span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white">{stats.totalActivity}</div>
            </div>
          </div>
          
          <div className="relative overflow-hidden bg-gradient-to-br from-green-500 to-emerald-600 dark:from-green-600 dark:to-emerald-700 p-4 sm:p-5 rounded-xl sm:rounded-2xl shadow-lg transform hover:scale-105 transition-transform duration-200">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Eye className="text-white" size={22} />
                </div>
                <span className="text-sm font-medium text-white/90">Просмотров</span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white">{stats.views}</div>
            </div>
          </div>
          
          <div className="relative overflow-hidden bg-gradient-to-br from-pink-500 to-rose-600 dark:from-pink-600 dark:to-rose-700 p-4 sm:p-5 rounded-xl sm:rounded-2xl shadow-lg transform hover:scale-105 transition-transform duration-200">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Heart className="text-white" size={22} />
                </div>
                <span className="text-sm font-medium text-white/90">В избранном</span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white">{stats.favorites}</div>
            </div>
          </div>
          
          <div className="relative overflow-hidden bg-gradient-to-br from-lime-500 to-green-600 dark:from-lime-600 dark:to-green-700 p-4 sm:p-5 rounded-xl sm:rounded-2xl shadow-lg transform hover:scale-105 transition-transform duration-200">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <PhoneCall className="text-white" size={22} />
                </div>
                <span className="text-sm font-medium text-white/90">Звонков</span>
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-white">{stats.calls}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
        {/* Блок автомобилей */}
        <div className="card-gradient p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 rounded-xl shadow-md">
                <CarIcon className="text-white" size={24} />
              </div>
              Автомобили
            </h2>
            <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded-full text-sm font-semibold">
              {cars.length}
            </span>
          </div>
          {cars.length > 0 ? (
            <div className="space-y-3">
              {cars.map((car) => {
                const primaryImage = (car as any).primary_image || ((car as any).images && (car as any).images.length > 0 ? (car as any).images[0] : null);
                const imageUrl = primaryImage 
                  ? `${primaryImage.image_path}`
                  : (car as any).image_url;
                
                return (
                  <button
                    key={car.id}
                    onClick={() => navigate(`/cars/${car.id}`)}
                    className="w-full text-left group relative overflow-hidden bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-lime-500 dark:hover:border-lime-400 hover:shadow-lg transition-all duration-200"
                  >
                    <div className="flex items-center gap-4 p-4">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={`${car.brand} ${car.model}`}
                          className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 flex items-center justify-center flex-shrink-0">
                          <CarIcon className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-lg text-gray-900 dark:text-gray-100 group-hover:text-lime-600 dark:group-hover:text-lime-400 transition-colors">
                          {car.brand} {car.model}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {car.year} год
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-lg font-bold text-lime-600 dark:text-lime-400">
                            {car.price.toLocaleString()} ₽
                          </span>
                          <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                            car.status === 'На продаже'
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                              : car.status === 'На модерации'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                              : car.status === 'Продано'
                              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                          }`}>
                            {car.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center mb-4">
                <CarIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Нет автомобилей</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">У этого пользователя пока нет объявлений</p>
            </div>
          )}
        </div>

        {/* Блок активности */}
        <div className="card-gradient p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 sm:gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 dark:from-purple-600 dark:to-purple-700 rounded-xl shadow-md">
                <ActivityIcon className="text-white" size={24} />
              </div>
              Последняя активность
            </h2>
            <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400 rounded-full text-sm font-semibold">
              {activities.length}
            </span>
          </div>
          {activities.length > 0 ? (
            <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
              {activities.map((activity, index) => {
                const getActionLabel = () => {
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
                    'other': 'Другое',
                  };
                  return labels[activity.action_type || 'other'] || activity.action || 'Другое';
                };

                const getActionIcon = () => {
                  const iconMap: Record<string, any> = {
                    'view_listing': Eye,
                    'add_to_favorites': Heart,
                    'remove_from_favorites': Heart,
                    'click_call': PhoneCall,
                    'click_message': PhoneCall,
                    'view_brand': ActivityIcon,
                    'view_model': ActivityIcon,
                    'view_year': ActivityIcon,
                    'view_generation': ActivityIcon,
                    'view_profile': UserIcon,
                    'search': ActivityIcon,
                    'filter': ActivityIcon,
                    'other': ActivityIcon,
                  };
                  return iconMap[activity.action_type || 'other'] || ActivityIcon;
                };

                const ActionIcon = getActionIcon();
                const isEven = index % 2 === 0;

                return (
                  <div 
                    key={activity.id} 
                    className={`group relative p-4 rounded-xl border transition-all duration-200 ${
                      isEven
                        ? 'bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-800/50 border-gray-200 dark:border-gray-700'
                        : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                    } hover:border-lime-500 dark:hover:border-lime-400 hover:shadow-md`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${
                        activity.action_type === 'view_listing' 
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                          : activity.action_type === 'add_to_favorites'
                          ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400'
                          : activity.action_type === 'click_call'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                          : 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
                      }`}>
                        <ActionIcon size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
                          {getActionLabel()}
                        </div>
                        {activity.entity_type === 'car' && activity.entity_id && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/cars/${activity.entity_id}`);
                            }}
                            className="text-xs text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 hover:underline font-medium mt-1 inline-flex items-center gap-1"
                          >
                            Перейти к объявлению →
                          </button>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <Clock size={12} className="text-gray-400 dark:text-gray-500" />
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(activity.created_at).toLocaleString('ru-RU')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center mb-4">
                <ActivityIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Нет активности</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">У этого пользователя пока нет активности</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserProfile;



