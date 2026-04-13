import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Car } from '../types';
import { Plus, Search, Edit, Trash2, Car as CarIcon, Filter, X } from 'lucide-react';

const Cars = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    seller_id: '',
    brand: '',
    model: '',
    year_min: '',
    year_max: '',
    price_min: '',
    price_max: '',
  });
  const [brands, setBrands] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    generation: '',
    year: new Date().getFullYear(),
    price: '',
    mileage: '',
    engine_volume: '',
    engine_power: '',
    fuel_type: '',
    transmission: '',
    drive_type: '',
    body_type: '',
    color: '',
    vin: '',
    status: 'На продаже',
    description: '',
    seller_id: '',
  });
  const [selectedImages, setSelectedImages] = useState<File[]>([]);

  useEffect(() => {
    fetchCars();
  }, [search, filters]);

  useEffect(() => {
    fetchUsers();
    fetchBrands();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      // Фильтруем только продавцов (частные продавцы и автосалоны)
      const sellers = (response.data.users || []).filter((user: any) => {
        const roles = typeof user.roles === 'string' ? JSON.parse(user.roles) : user.roles;
        return Array.isArray(roles) && (roles.includes('private_seller') || roles.includes('car_dealership'));
      });
      setUsers(sellers);
    } catch (error) {
      console.error('Ошибка при загрузке продавцов:', error);
    }
  };

  const fetchBrands = async () => {
    try {
      const response = await api.get('/cars');
      const allCars = response.data.cars || [];
      const uniqueBrands = [...new Set(allCars.map((car: Car) => car.brand).filter(Boolean))].sort();
      setBrands(uniqueBrands);
    } catch (error) {
      console.error('Ошибка при загрузке марок:', error);
    }
  };

  const fetchCars = async () => {
    try {
      setLoading(true);
      const params: any = {};
      
      if (search) params.search = search;
      if (filters.status) params.status = filters.status;
      if (filters.seller_id) params.seller_id = filters.seller_id;
      if (filters.brand) params.brand = filters.brand;
      if (filters.model) params.model = filters.model;
      if (filters.year_min) params.year_min = filters.year_min;
      if (filters.year_max) params.year_max = filters.year_max;
      if (filters.price_min) params.price_min = filters.price_min;
      if (filters.price_max) params.price_max = filters.price_max;

      const response = await api.get('/cars', { params });
      setCars(response.data.cars);
    } catch (error) {
      console.error('Ошибка при загрузке автомобилей:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setFilters({
      status: '',
      seller_id: '',
      brand: '',
      model: '',
      year_min: '',
      year_max: '',
      price_min: '',
      price_max: '',
    });
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.seller_id) {
      alert('Пожалуйста, выберите продавца');
      return;
    }
    
    try {
      const data = {
        ...formData,
        price: parseFloat(formData.price),
        mileage: formData.mileage ? parseInt(formData.mileage) : null,
        year: parseInt(formData.year.toString()),
        engine_volume: formData.engine_volume ? parseFloat(formData.engine_volume) : null,
        engine_power: formData.engine_power ? parseInt(formData.engine_power) : null,
        seller_id: parseInt(formData.seller_id),
      };

      let carId: number;
      if (editingCar) {
        await api.put(`/cars/${editingCar.id}`, data);
        carId = editingCar.id;
      } else {
        const response = await api.post('/cars', data);
        carId = response.data.id;
      }

      // Загружаем изображения, если они выбраны
      if (selectedImages.length > 0) {
        const formDataImages = new FormData();
        selectedImages.forEach((file) => {
          formDataImages.append('images', file);
        });
        
        try {
          // Используем api клиент для multipart/form-data
          // axios автоматически установит правильный Content-Type для FormData
          const uploadResponse = await api.post(`/cars/${carId}/images`, formDataImages);
          console.log('Изображения успешно загружены:', uploadResponse.data);
        } catch (error: any) {
          console.error('Ошибка при загрузке изображений:', error);
          console.error('Детали ошибки:', error.response?.data);
          if (error.response?.data?.message) {
            alert(`Ошибка при загрузке изображений: ${error.response.data.message}`);
          } else {
            alert('Ошибка при загрузке изображений. Убедитесь, что multer установлен на сервере.');
          }
          // Не прерываем процесс, автомобиль уже создан
        }
      }

      setShowModal(false);
      setEditingCar(null);
      resetForm();
      setSelectedImages([]);
      fetchCars();
    } catch (error) {
      console.error('Ошибка при сохранении автомобиля:', error);
      alert('Ошибка при сохранении');
    }
  };

  const handleEdit = (car: Car) => {
    setEditingCar(car);
    setFormData({
      brand: car.brand,
      model: car.model,
      generation: car.generation || '',
      year: car.year,
      price: car.price.toString(),
      mileage: car.mileage?.toString() || '',
      engine_volume: car.engine_volume?.toString() || '',
      engine_power: car.engine_power?.toString() || '',
      fuel_type: car.fuel_type || '',
      transmission: car.transmission || '',
      drive_type: car.drive_type || '',
      body_type: car.body_type || '',
      color: car.color || '',
      vin: car.vin || '',
      status: car.status,
      description: car.description || '',
      seller_id: (car as any).seller_id?.toString() || '',
    });
    setSelectedImages([]);
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Вы уверены, что хотите удалить этот автомобиль?')) return;

    try {
      await api.delete(`/cars/${id}`);
      fetchCars();
    } catch (error) {
      console.error('Ошибка при удалении автомобиля:', error);
      alert('Ошибка при удалении');
    }
  };

  const resetForm = () => {
    setFormData({
      brand: '',
      model: '',
      generation: '',
      year: new Date().getFullYear(),
      price: '',
      mileage: '',
      engine_volume: '',
      engine_power: '',
      fuel_type: '',
      transmission: '',
      drive_type: '',
      body_type: '',
      color: '',
      vin: '',
      status: 'На продаже',
      description: '',
      seller_id: '',
    });
    setSelectedImages([]);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setSelectedImages((prev) => [...prev, ...files]);
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-1 sm:mb-2">Автомобили</h1>
          <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">Управление автомобилями на платформе</p>
        </div>
        <button
          onClick={() => {
            setEditingCar(null);
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center justify-center gap-2 bg-lime-600 dark:bg-lime-500 text-white px-4 py-2.5 rounded-lg hover:bg-lime-700 dark:hover:bg-lime-600 transition-colors text-sm sm:text-base whitespace-nowrap"
        >
          <Plus size={20} />
          Добавить автомобиль
        </button>
      </div>

      <div className="mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
            <input
              type="text"
              placeholder="Поиск по марке или модели..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-3 border rounded-lg transition-colors ${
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
              className="flex items-center gap-2 px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <X size={20} />
              Сбросить
            </button>
          )}
        </div>

        {showFilters && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Статус</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все статусы</option>
                  <option value="На продаже">На продаже</option>
                  <option value="На модерации">На модерации</option>
                  <option value="Продано">Продано</option>
                  <option value="Архив">Архив</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Продавец</label>
                <select
                  value={filters.seller_id}
                  onChange={(e) => setFilters({ ...filters, seller_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все продавцы</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Марка</label>
                <select
                  value={filters.brand}
                  onChange={(e) => setFilters({ ...filters, brand: e.target.value, model: '' })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                >
                  <option value="">Все марки</option>
                  {brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Модель</label>
                <input
                  type="text"
                  value={filters.model}
                  onChange={(e) => setFilters({ ...filters, model: e.target.value })}
                  placeholder="Введите модель..."
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Год от</label>
                <input
                  type="number"
                  value={filters.year_min}
                  onChange={(e) => setFilters({ ...filters, year_min: e.target.value })}
                  placeholder="2000"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Год до</label>
                <input
                  type="number"
                  value={filters.year_max}
                  onChange={(e) => setFilters({ ...filters, year_max: e.target.value })}
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Цена от (₽)</label>
                <input
                  type="number"
                  value={filters.price_min}
                  onChange={(e) => setFilters({ ...filters, price_min: e.target.value })}
                  placeholder="0"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Цена до (₽)</label>
                <input
                  type="number"
                  value={filters.price_max}
                  onChange={(e) => setFilters({ ...filters, price_max: e.target.value })}
                  placeholder="10000000"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Фото
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Марка / Модель
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Год
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Пробег
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Цена
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                  Продавец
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
              {cars.map((car) => {
                const primaryImage = (car as any).primary_image || ((car as any).images && (car as any).images.length > 0 ? (car as any).images[0] : null);
                const imageUrl = primaryImage 
                  ? `${primaryImage.image_path}`
                  : (car as any).image_url;
                
                return (
                <tr key={car.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-transparent dark:hover:from-gray-700/50 dark:hover:to-transparent transition-all duration-200 group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {imageUrl ? (
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden shadow-md ring-2 ring-gray-200 dark:ring-gray-700 group-hover:ring-lime-500 dark:group-hover:ring-lime-400 transition-all">
                        <img
                          src={imageUrl}
                          alt={`${car.brand} ${car.model}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-20 h-20 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 rounded-xl flex items-center justify-center shadow-md ring-2 ring-gray-200 dark:ring-gray-700">
                        <CarIcon size={28} className="text-gray-400 dark:text-gray-500" />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => navigate(`/cars/${car.id}`)}
                      className="text-sm font-semibold text-lime-600 dark:text-lime-400 hover:text-lime-700 dark:hover:text-lime-300 hover:underline transition-colors"
                    >
                      {car.brand} {car.model}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{car.year}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {car.mileage ? `${car.mileage.toLocaleString('ru-RU')} км` : '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      {car.price.toLocaleString('ru-RU')} ₽
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {(car as any).seller_name && (car as any).seller_id ? (
                      <button
                        onClick={() => navigate(`/users/${(car as any).seller_id}`)}
                        className="text-left hover:opacity-80 transition-opacity group/seller"
                      >
                        <div className="font-semibold text-sm text-lime-600 dark:text-lime-400 group-hover/seller:text-lime-700 dark:group-hover/seller:text-lime-300 group-hover/seller:underline transition-colors">
                          {(car as any).seller_name}
                        </div>
                        {(car as any).seller_email && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{(car as any).seller_email}</div>
                        )}
                      </button>
                    ) : (
                      <span className="text-sm text-gray-400 dark:text-gray-500">Не указан</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full shadow-sm ${
                        (() => {
                          const status = car.status || '';
                          const statusMap: Record<string, string> = {
                            'available': 'На продаже',
                            'sold': 'Продано',
                            'reserved': 'На модерации',
                            'На продаже': 'На продаже',
                            'На модерации': 'На модерации',
                            'Продано': 'Продано',
                            'Архив': 'Архив'
                          };
                          const normalizedStatus = statusMap[status] || status;
                          if (normalizedStatus === 'На продаже') return 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800';
                          if (normalizedStatus === 'На модерации') return 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800';
                          if (normalizedStatus === 'Продано') return 'bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
                          return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-600';
                        })()
                      }`}
                    >
                      {(() => {
                        const statusMap: Record<string, string> = {
                          'available': 'На продаже',
                          'sold': 'Продано',
                          'reserved': 'На модерации',
                          'На продаже': 'На продаже',
                          'На модерации': 'На модерации',
                          'Продано': 'Продано',
                          'Архив': 'Архив'
                        };
                        return statusMap[car.status || ''] || car.status || 'Не указан';
                      })()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(car)}
                        className="p-2 rounded-lg bg-lime-50 dark:bg-lime-900/20 text-lime-600 dark:text-lime-400 hover:bg-lime-100 dark:hover:bg-lime-900/30 hover:scale-110 transition-all duration-200 shadow-sm"
                        title="Редактировать"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(car.id)}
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {editingCar ? 'Редактировать автомобиль' : 'Добавить автомобиль'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Марка *</label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Модель *</label>
                  <input
                    type="text"
                    required
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Поколение</label>
                  <input
                    type="text"
                    value={formData.generation}
                    onChange={(e) => setFormData({ ...formData, generation: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Год *</label>
                  <input
                    type="number"
                    required
                    min="1900"
                    max="2100"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Цена *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Пробег (км)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.mileage}
                    onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Объем двигателя (л)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.engine_volume}
                    onChange={(e) => setFormData({ ...formData, engine_volume: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Мощность (л.с.)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.engine_power}
                    onChange={(e) => setFormData({ ...formData, engine_power: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Тип топлива</label>
                  <select
                    value={formData.fuel_type}
                    onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="">Не указано</option>
                    <option value="petrol">Бензин</option>
                    <option value="diesel">Дизель</option>
                    <option value="hybrid">Гибрид</option>
                    <option value="electric">Электрический</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">КПП</label>
                  <select
                    value={formData.transmission}
                    onChange={(e) => setFormData({ ...formData, transmission: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="">Не указано</option>
                    <option value="manual">Механика</option>
                    <option value="automatic">Автомат</option>
                    <option value="cvt">Вариатор</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Привод</label>
                  <select
                    value={formData.drive_type}
                    onChange={(e) => setFormData({ ...formData, drive_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="">Не указано</option>
                    <option value="front">Передний</option>
                    <option value="rear">Задний</option>
                    <option value="all">Полный</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Тип кузова</label>
                  <select
                    value={formData.body_type}
                    onChange={(e) => setFormData({ ...formData, body_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="">Не указано</option>
                    <option value="sedan">Седан</option>
                    <option value="hatchback">Хэтчбек</option>
                    <option value="wagon">Универсал</option>
                    <option value="suv">Внедорожник</option>
                    <option value="coupe">Купе</option>
                    <option value="convertible">Кабриолет</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Цвет</label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">VIN</label>
                  <input
                    type="text"
                    value={formData.vin}
                    onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Статус публикации</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="На продаже">На продаже</option>
                    <option value="На модерации">На модерации</option>
                    <option value="Продано">Продано</option>
                    <option value="Архив">Архив</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Продавец *</label>
                  <select
                    required
                    value={formData.seller_id}
                    onChange={(e) => setFormData({ ...formData, seller_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                  >
                    <option value="">Выберите продавца</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} {user.email ? `(${user.email})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Фотографии автомобиля
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
                {selectedImages.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {selectedImages.map((file, index) => (
                      <div key={index} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {editingCar && (editingCar as any).images && (editingCar as any).images.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Текущие фотографии:</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {(editingCar as any).images.map((img: any) => (
                        <div key={img.id} className="relative">
                          <img
                            src={`${img.image_path}`}
                            alt={img.image_name || 'Car image'}
                            className="w-full h-32 object-cover rounded-lg"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Описание</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-lime-500 focus:border-transparent outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCar(null);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-lime-600 dark:bg-lime-500 text-white rounded-lg hover:bg-lime-700 dark:hover:bg-lime-600 transition-colors"
                >
                  {editingCar ? 'Сохранить' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cars;

