import { useEffect, useState } from 'react';
import api from '../api/client';
import { Admin, User } from '../types';
import { Trash2, Shield, UserPlus, Users, Edit, X, Upload, Camera, Car, CheckCircle, XCircle, BarChart3 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { InfoCard } from '../components/InfoCard';
import { StatCard } from '../components/StatCard';

const AdminPanel = () => {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showUserEditModal, setShowUserEditModal] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [searchUser, setSearchUser] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState({
    email: '',
    name: '',
    phone: '',
    roles: ['buyer'] as string[],
    status: 'Активен',
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'analyst' as 'super_admin' | 'marketer' | 'analyst' | 'technician',
  });
  const [carsForModeration, setCarsForModeration] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchAdmins();
    fetchUsers();
    fetchCarsForModeration();
    fetchStats();
  }, []);

  useEffect(() => {
    if (searchUser) {
      fetchUsers();
    }
  }, [searchUser]);

  const fetchCarsForModeration = async () => {
    try {
      const response = await api.get('/cars', { params: { status: 'На модерации' } });
      setCarsForModeration(response.data.cars || []);
    } catch (error) {
      console.error('Ошибка при загрузке автомобилей на модерации:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Ошибка при загрузке статистики:', error);
    }
  };

  const handleModerateCar = async (carId: number, action: 'approve' | 'reject') => {
    try {
      const status = action === 'approve' ? 'На продаже' : 'Архив';
      await api.put(`/cars/${carId}`, { status });
      fetchCarsForModeration();
      alert(`Автомобиль ${action === 'approve' ? 'одобрен' : 'отклонен'}`);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Ошибка при модерации');
    }
  };

  const fetchAdmins = async () => {
    try {
      const response = await api.get('/admin/admins');
      setAdmins(response.data);
    } catch (error) {
      console.error('Ошибка при загрузке администраторов:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const params = searchUser ? { search: searchUser } : {};
      const response = await api.get('/users', { params });
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Ошибка при загрузке пользователей:', error);
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    let roles: string[] = ['buyer'];
    try {
      if (typeof user.roles === 'string') {
        roles = JSON.parse(user.roles);
      } else if (Array.isArray(user.roles)) {
        roles = user.roles;
      }
    } catch (e) {
      // Если не удалось распарсить, оставляем buyer
    }
    
    setUserFormData({
      email: user.email,
      name: user.name,
      phone: user.phone || '',
      roles,
      status: user.status || 'Активен',
    });
    setAvatarPreview(user.avatar_url ? `${user.avatar_url}` : null);
    setAvatarFile(null);
    setShowUserEditModal(true);
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      // Обновляем данные пользователя
      await api.put(`/users/${editingUser.id}`, userFormData);

      // Загружаем аватар, если выбран новый файл
      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        await api.post(`/users/${editingUser.id}/avatar`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      }

      setShowUserEditModal(false);
      setEditingUser(null);
      setAvatarFile(null);
      setAvatarPreview(null);
      fetchUsers();
      alert('Профиль пользователя успешно обновлен');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Ошибка при обновлении профиля');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleUserRole = (role: string) => {
    setUserFormData(prev => {
      const roles = [...prev.roles];
      const index = roles.indexOf(role);
      if (index > -1) {
        roles.splice(index, 1);
      } else {
        roles.push(role);
      }
      return { ...prev, roles };
    });
  };

  const getRoleLabel = (role: string) => {
    if (role === 'buyer') return 'Покупатель';
    if (role === 'private_seller') return 'Частный продавец';
    if (role === 'dealership' || role === 'car_dealership') return 'Автодилер';
    return role;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/admins', formData);
      setShowModal(false);
      setFormData({ email: '', password: '', name: '' });
      fetchAdmins();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Ошибка при создании администратора');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Вы уверены, что хотите удалить этого администратора?')) return;

    try {
      await api.delete(`/admin/admins/${id}`);
      fetchAdmins();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Ошибка при удалении администратора');
    }
  };

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Админ-панель"
        description="Управление администраторами, пользователями, модерацией и системой"
        icon={Shield}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div></div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 shadow-md hover:shadow-lg font-semibold text-sm sm:text-base"
        >
          <UserPlus size={20} />
          Добавить администратора
        </button>
      </div>

      {/* Статистика */}
      {stats && (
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
            title="На модерации"
            value={stats.moderationCars}
            change={`${carsForModeration.length} требуют внимания`}
            icon={Shield}
            color="yellow"
          />
          <StatCard
            title="Всего активностей"
            value={stats.totalActivity}
            change="За все время"
            icon={BarChart3}
            color="orange"
          />
        </div>
      )}

      {/* Модерация автомобилей */}
      {carsForModeration.length > 0 && (
        <InfoCard title="Автомобили на модерации" icon={Shield} className="mb-8">
          <div className="space-y-4 max-h-96 overflow-y-auto custom-scrollbar">
            {carsForModeration.map((car: any) => (
              <div
                key={car.id}
                className="p-4 bg-gradient-to-r from-yellow-50 to-yellow-100/50 dark:from-yellow-900/20 dark:to-yellow-900/10 rounded-xl border border-yellow-200/50 dark:border-yellow-800/50"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between">
                  <div className="flex-1 mb-3 sm:mb-0">
                    <h3 className="font-bold text-gray-900 dark:text-gray-100 mb-2">
                      {car.brand} {car.model} {car.year}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Цена: {car.price ? new Intl.NumberFormat('ru-RU').format(car.price) + ' ₽' : 'Не указана'}
                    </p>
                    {car.description && (
                      <p className="text-sm text-gray-500 dark:text-gray-500 line-clamp-2">{car.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleModerateCar(car.id, 'approve')}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors"
                    >
                      <CheckCircle size={18} />
                      Одобрить
                    </button>
                    <button
                      onClick={() => handleModerateCar(car.id, 'reject')}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors"
                    >
                      <XCircle size={18} />
                      Отклонить
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </InfoCard>
      )}

      {/* Секция редактирования пользователей */}
      <div className="mb-8 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-lime-500/10 via-green-500/10 to-emerald-500/10 dark:from-lime-500/20 dark:via-green-500/20 dark:to-emerald-500/20 border-b border-gray-200/50 dark:border-gray-700/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-gradient-to-br from-lime-500 to-green-600 dark:from-lime-600 dark:to-green-700 rounded-xl shadow-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent">
                Редактирование профилей пользователей
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Поиск и редактирование профилей пользователей</p>
            </div>
          </div>
        </div>
        
        <div className="p-6">
          <div className="mb-6">
            <div className="relative">
              <Users className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
              <input
                type="text"
                placeholder="Поиск пользователя по имени или email..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all shadow-sm hover:shadow-md"
              />
            </div>
          </div>
          
          {users.length > 0 && (
            <div className="max-h-96 overflow-y-auto custom-scrollbar space-y-3">
              {users.map((user) => {
                const roles = (() => { try { return typeof user.roles === 'string' ? JSON.parse(user.roles) : user.roles; } catch { return ['buyer']; } })();
                return (
                  <div
                    key={user.id}
                    className="group p-5 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700 hover:border-lime-500 dark:hover:border-lime-400 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className="relative">
                          {user.avatar_url ? (
                            <img
                              src={`${user.avatar_url}`}
                              alt={user.name}
                              className="w-16 h-16 rounded-2xl object-cover ring-4 ring-lime-500/20 dark:ring-lime-400/20 shadow-md group-hover:ring-lime-500/40 dark:group-hover:ring-lime-400/40 transition-all"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-lime-500 via-green-500 to-emerald-600 dark:from-lime-600 dark:via-green-600 dark:to-emerald-700 flex items-center justify-center text-white font-bold text-xl shadow-lg ring-4 ring-lime-500/20 dark:ring-lime-400/20 group-hover:ring-lime-500/40 dark:group-hover:ring-lime-400/40 transition-all">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-lg text-gray-900 dark:text-gray-100 mb-1 group-hover:text-lime-600 dark:group-hover:text-lime-400 transition-colors">
                            {user.name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                            <span>{user.email}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {Array.isArray(roles) && roles.map((role) => (
                              <span
                                key={role}
                                className="px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r from-lime-100 to-green-100 dark:from-lime-900/40 dark:to-green-900/40 text-lime-800 dark:text-lime-300 border border-lime-200 dark:border-lime-800"
                              >
                                {getRoleLabel(role)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleEditUser(user)}
                        className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-3 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 font-semibold text-sm flex-shrink-0"
                      >
                        <Edit size={18} />
                        Редактировать
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          
          {searchUser && users.length === 0 && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                <Users className="w-10 h-10 text-gray-400 dark:text-gray-600" />
              </div>
              <p className="text-lg font-medium text-gray-500 dark:text-gray-400">Пользователи не найдены</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Попробуйте изменить поисковый запрос</p>
            </div>
          )}
          
          {!searchUser && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-lime-100 to-green-100 dark:from-lime-900/30 dark:to-green-900/30 mb-4">
                <Users className="w-10 h-10 text-lime-600 dark:text-lime-400" />
              </div>
              <p className="text-lg font-medium text-gray-500 dark:text-gray-400">Начните поиск пользователя</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Введите имя или email для поиска</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Имя
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Роль
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Дата создания
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {admins.map((admin) => (
                <tr key={admin.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-lime-100 dark:bg-lime-900/30 rounded-lg">
                        <Shield size={18} className="text-lime-600 dark:text-lime-400" />
                      </div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{admin.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{admin.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        admin.role === 'super_admin'
                          ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400'
                          : admin.role === 'marketer'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                          : admin.role === 'analyst'
                          ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
                          : admin.role === 'technician'
                          ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {admin.role === 'super_admin' ? 'Супер-администратор' : 
                       admin.role === 'marketer' ? 'Маркетолог' :
                       admin.role === 'analyst' ? 'Аналитик' :
                       admin.role === 'technician' ? 'Технический специалист' : 'Администратор'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {admin.created_at ? new Date(admin.created_at).toLocaleDateString('ru-RU') : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {admin.role !== 'super_admin' && (
                      <button
                        onClick={() => handleDelete(admin.id)}
                        className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Добавить администратора</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Имя *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Пароль *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  placeholder="Минимум 6 символов"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Роль *</label>
                <select
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="analyst">Аналитик</option>
                  <option value="marketer">Маркетолог</option>
                  <option value="technician">Технический специалист</option>
                  <option value="super_admin">Супер-администратор</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setFormData({ email: '', password: '', name: '', role: 'analyst' });
                  }}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-lime-600 dark:bg-lime-500 text-white rounded-lg hover:bg-lime-700 dark:hover:bg-lime-600 transition-colors"
                >
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования пользователя */}
      {showUserEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200/50 dark:border-gray-700/50">
            <div className="p-6 bg-gradient-to-r from-lime-500/10 via-green-500/10 to-emerald-500/10 dark:from-lime-500/20 dark:via-green-500/20 dark:to-emerald-500/20 border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent">
                  Редактирование профиля пользователя
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Обновите информацию о пользователе</p>
              </div>
              <button
                onClick={() => {
                  setShowUserEditModal(false);
                  setEditingUser(null);
                  setAvatarFile(null);
                  setAvatarPreview(null);
                }}
                className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleUserSubmit} className="p-6 space-y-6">
              {/* Аватар */}
              <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Аватар</label>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    {avatarPreview ? (
                      <div className="relative">
                        <img
                          src={avatarPreview}
                          alt="Preview"
                          className="w-28 h-28 rounded-2xl object-cover ring-4 ring-lime-500/30 dark:ring-lime-400/30 shadow-lg"
                        />
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/20 to-transparent"></div>
                      </div>
                    ) : (
                      <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-lime-500 via-green-500 to-emerald-600 dark:from-lime-600 dark:via-green-600 dark:to-emerald-700 flex items-center justify-center ring-4 ring-lime-500/30 dark:ring-lime-400/30 shadow-lg">
                        <Camera size={40} className="text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="flex items-center gap-3 px-5 py-3 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 cursor-pointer shadow-md hover:shadow-lg font-semibold">
                      <Upload size={20} />
                      <span>Загрузить аватар</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                    {avatarFile && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-3 flex items-center gap-2">
                        <span className="px-3 py-1 bg-lime-100 dark:bg-lime-900/30 text-lime-800 dark:text-lime-300 rounded-lg font-medium">
                          {avatarFile.name}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Основные поля */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Email */}
                <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Email *</label>
                  <input
                    type="email"
                    required
                    value={userFormData.email}
                    onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                  />
                </div>

                {/* Имя */}
                <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Имя *</label>
                  <input
                    type="text"
                    required
                    value={userFormData.name}
                    onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Телефон */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Телефон</label>
                <input
                  type="tel"
                  value={userFormData.phone}
                  onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                  placeholder="+7 (999) 123-45-67"
                />
              </div>

              {/* Роли */}
              <div className="p-4 sm:p-5 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 sm:mb-4">Роли</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {['buyer', 'private_seller', 'car_dealership'].map((role) => (
                    <label
                      key={role}
                      className={`flex items-center gap-3 cursor-pointer p-4 rounded-xl border-2 transition-all duration-300 ${
                        userFormData.roles.includes(role)
                          ? 'border-lime-500 dark:border-lime-400 bg-gradient-to-br from-lime-50 to-green-50 dark:from-lime-900/30 dark:to-green-900/30 shadow-md'
                          : 'border-gray-200 dark:border-gray-700 hover:border-lime-300 dark:hover:border-lime-700 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={userFormData.roles.includes(role)}
                        onChange={() => toggleUserRole(role)}
                        className="w-5 h-5 text-lime-600 dark:text-lime-500 border-gray-300 dark:border-gray-600 rounded focus:ring-lime-500"
                      />
                      <span className={`text-sm font-semibold ${
                        userFormData.roles.includes(role)
                          ? 'text-lime-800 dark:text-lime-300'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}>
                        {getRoleLabel(role)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Статус */}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Статус аккаунта</label>
                <select
                  value={userFormData.status}
                  onChange={(e) => setUserFormData({ ...userFormData, status: e.target.value })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                >
                  <option value="Активен">Активен</option>
                  <option value="Заблокирован">Заблокирован</option>
                  <option value="На модерации">На модерации</option>
                </select>
              </div>

              {/* Информация о пользователе */}
              <div className="p-5 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700/50 dark:to-gray-800/50 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                  <Users size={18} />
                  Дополнительная информация
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded-lg">
                    <span className="font-medium text-gray-600 dark:text-gray-400">ID:</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{editingUser.id}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded-lg">
                    <span className="font-medium text-gray-600 dark:text-gray-400">Дата регистрации:</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {new Date(editingUser.created_at).toLocaleString('ru-RU')}
                    </span>
                  </div>
                  {editingUser.last_activity && (
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded-lg">
                      <span className="font-medium text-gray-600 dark:text-gray-400">Последняя активность:</span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {new Date(editingUser.last_activity).toLocaleString('ru-RU')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserEditModal(false);
                    setEditingUser(null);
                    setAvatarFile(null);
                    setAvatarPreview(null);
                  }}
                  className="px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all font-semibold"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 shadow-md hover:shadow-lg font-semibold"
                >
                  Сохранить изменения
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;

