import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { User } from '../types';
import { Plus, Search, Edit, Trash2, Mail, Phone } from 'lucide-react';

const Users = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    phone: '',
    roles: ['buyer'] as string[],
    status: 'Активен',
  });

  useEffect(() => {
    fetchUsers();
  }, [search]);

  const fetchUsers = async () => {
    try {
      const params = search ? { search } : {};
      const response = await api.get('/users', { params });
      setUsers(response.data.users);
    } catch (error) {
      console.error('Ошибка при загрузке пользователей:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, formData);
      } else {
        await api.post('/users', formData);
      }

      setShowModal(false);
      setEditingUser(null);
      resetForm();
      fetchUsers();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Ошибка при сохранении');
    }
  };

  const handleEdit = (user: User) => {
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
    
    setFormData({
      email: user.email,
      name: user.name,
      phone: user.phone || '',
      roles,
      status: user.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя?')) return;

    try {
      await api.delete(`/users/${id}`);
      fetchUsers();
    } catch (error) {
      console.error('Ошибка при удалении пользователя:', error);
      alert('Ошибка при удалении');
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      name: '',
      phone: '',
      roles: ['buyer'],
      status: 'Активен',
    });
  };

  const toggleRole = (role: string) => {
    setFormData(prev => {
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

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  const getRoleLabel = (role: string) => {
    if (role === 'buyer') return 'Покупатель';
    if (role === 'private_seller') return 'Продавец';
    if (role === 'dealership' || role === 'car_dealership') return 'Автодилер';
    return role;
  };

  const getUserRoles = (user: User): string[] => {
    try {
      if (typeof user.roles === 'string') {
        return JSON.parse(user.roles);
      } else if (Array.isArray(user.roles)) {
        return user.roles;
      }
    } catch (e) {}
    return ['buyer'];
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent mb-1 sm:mb-2">
            Пользователи
          </h1>
          <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">Управление пользователями и клиентскими данными</p>
        </div>
        <button
          onClick={() => {
            setEditingUser(null);
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 shadow-md hover:shadow-lg font-semibold text-sm sm:text-base whitespace-nowrap"
        >
          <Plus size={20} />
          Добавить пользователя
        </button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
          <input
            type="text"
            placeholder="Поиск по имени или email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all shadow-sm hover:shadow-md"
          />
        </div>
      </div>

      <div className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Имя
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Роли
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Телефон
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Дата регистрации
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Статус
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {users.map((user) => {
                const roles = getUserRoles(user);
                return (
                  <tr key={user.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-transparent dark:hover:from-gray-700/50 dark:hover:to-transparent transition-all duration-200 group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        {user.avatar_url ? (
                          <div className="relative">
                            <img
                              src={`${user.avatar_url}`}
                              alt={user.name}
                              className="w-12 h-12 rounded-xl object-cover ring-2 ring-gray-200 dark:ring-gray-700 group-hover:ring-lime-500 dark:group-hover:ring-lime-400 transition-all shadow-md"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-lime-500 via-green-500 to-emerald-600 dark:from-lime-600 dark:via-green-600 dark:to-emerald-700 flex items-center justify-center text-white font-bold text-lg shadow-lg ring-2 ring-gray-200 dark:ring-gray-700 group-hover:ring-lime-500 dark:group-hover:ring-lime-400 transition-all">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <button
                          onClick={() => navigate(`/users/${user.id}`)}
                          className="text-sm font-semibold text-lime-600 dark:text-lime-400 hover:text-lime-700 dark:hover:text-lime-300 hover:underline transition-colors"
                        >
                          {user.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                        <Mail size={16} className="text-gray-400 dark:text-gray-500" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {roles.map((role) => (
                          <span
                            key={role}
                            className="px-3 py-1 text-xs font-semibold rounded-full bg-gradient-to-r from-lime-100 to-green-100 dark:from-lime-900/40 dark:to-green-900/40 text-lime-800 dark:text-lime-300 border border-lime-200 dark:border-lime-800"
                          >
                            {getRoleLabel(role)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user.phone ? (
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                          <Phone size={16} className="text-gray-400 dark:text-gray-500" />
                          {user.phone}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-500">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {new Date(user.created_at).toLocaleDateString('ru-RU')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full shadow-sm ${
                          (() => {
                            const status = user.status || '';
                            const statusMap: Record<string, string> = {
                              'active': 'Активен',
                              'inactive': 'Заблокирован',
                              'Активен': 'Активен',
                              'Заблокирован': 'Заблокирован',
                              'На модерации': 'На модерации'
                            };
                            const normalizedStatus = statusMap[status] || status;
                            if (normalizedStatus === 'Активен') return 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800';
                            if (normalizedStatus === 'Заблокирован') return 'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800';
                            if (normalizedStatus === 'На модерации') return 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800';
                            return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-600';
                          })()
                        }`}
                      >
                        {(() => {
                          const statusMap: Record<string, string> = {
                            'active': 'Активен',
                            'inactive': 'Заблокирован',
                            'Активен': 'Активен',
                            'Заблокирован': 'Заблокирован',
                            'На модерации': 'На модерации'
                          };
                          return statusMap[user.status || ''] || user.status || 'Не указан';
                        })()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="p-2 rounded-lg bg-lime-50 dark:bg-lime-900/20 text-lime-600 dark:text-lime-400 hover:bg-lime-100 dark:hover:bg-lime-900/30 hover:scale-110 transition-all duration-200 shadow-sm"
                          title="Редактировать"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 hover:scale-110 transition-all duration-200 shadow-sm"
                          title="Удалить"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-2xl max-w-lg w-full border border-gray-200/50 dark:border-gray-700/50">
            <div className="p-6 bg-gradient-to-r from-lime-500/10 via-green-500/10 to-emerald-500/10 dark:from-lime-500/20 dark:via-green-500/20 dark:to-emerald-500/20 border-b border-gray-200/50 dark:border-gray-700/50">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent">
                {editingUser ? 'Редактировать пользователя' : 'Добавить пользователя'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {editingUser ? 'Обновите информацию о пользователе' : 'Создайте нового пользователя'}
              </p>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {!editingUser && (
                <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                  />
                </div>
              )}
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Имя *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                />
              </div>
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Телефон</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                  placeholder="+7 (999) 123-45-67"
                />
              </div>
              <div className="p-4 sm:p-5 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 sm:mb-4">Роли</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {['buyer', 'private_seller', 'car_dealership'].map((role) => (
                    <label
                      key={role}
                      className={`flex items-center gap-3 cursor-pointer p-4 rounded-xl border-2 transition-all duration-300 ${
                        formData.roles.includes(role)
                          ? 'border-lime-500 dark:border-lime-400 bg-gradient-to-br from-lime-50 to-green-50 dark:from-lime-900/30 dark:to-green-900/30 shadow-md'
                          : 'border-gray-200 dark:border-gray-700 hover:border-lime-300 dark:hover:border-lime-700 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.roles.includes(role)}
                        onChange={() => toggleRole(role)}
                        className="w-5 h-5 text-lime-600 dark:text-lime-500 border-gray-300 dark:border-gray-600 rounded focus:ring-lime-500"
                      />
                      <span className={`text-sm font-semibold ${
                        formData.roles.includes(role)
                          ? 'text-lime-800 dark:text-lime-300'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}>
                        {role === 'buyer' && 'Покупатель'}
                        {role === 'private_seller' && 'Частный продавец'}
                        {(role === 'dealership' || role === 'car_dealership') && 'Автодилер'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="p-4 bg-white dark:bg-gray-800 rounded-xl border-2 border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Статус аккаунта</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-lime-500 dark:focus:border-lime-400 outline-none transition-all"
                >
                  <option value="Активен">Активен</option>
                  <option value="Заблокирован">Заблокирован</option>
                  <option value="На модерации">На модерации</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingUser(null);
                    resetForm();
                  }}
                  className="px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all font-semibold"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-500 dark:to-green-500 text-white rounded-xl hover:from-lime-700 hover:to-green-700 dark:hover:from-lime-600 dark:hover:to-green-600 transition-all duration-300 shadow-md hover:shadow-lg font-semibold"
                >
                  {editingUser ? 'Сохранить' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;

