import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Car } from '../types';
import { ArrowLeft, Car as CarIcon, Calendar, Gauge, Fuel, Settings, User, Zap, Wrench, Palette, Hash } from 'lucide-react';

const CarDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    if (id) {
      fetchCar();
    }
  }, [id]);

  const fetchCar = async () => {
    try {
      const response = await api.get(`/cars/${id}`);
      setCar(response.data);
    } catch (error) {
      console.error('Ошибка при загрузке автомобиля:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, string> = {
      'На продаже': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      'На модерации': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      'Продано': 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      'Архив': 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
    };
    return statusMap[status] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300';
  };

  const getFuelTypeLabel = (type?: string) => {
    const labels: Record<string, string> = {
      'petrol': 'Бензин',
      'diesel': 'Дизель',
      'electric': 'Электрический',
      'hybrid': 'Гибрид',
    };
    return labels[type || ''] || type || 'Не указано';
  };

  const getTransmissionLabel = (type?: string) => {
    const labels: Record<string, string> = {
      'manual': 'Механика',
      'automatic': 'Автомат',
      'cvt': 'Вариатор',
    };
    return labels[type || ''] || type || 'Не указано';
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-900 dark:text-gray-100">Загрузка...</div>;
  }

  if (!car) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 dark:text-gray-400 mb-4">Автомобиль не найден</p>
        <button
          onClick={() => navigate('/cars')}
          className="px-4 py-2 bg-lime-600 text-white rounded-lg hover:bg-lime-700"
        >
          Вернуться к списку
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <button
        onClick={() => navigate('/cars')}
        className="mb-6 flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
      >
        <ArrowLeft size={20} />
        Назад к списку автомобилей
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
        {/* Галерея изображений */}
        <div className="card-gradient p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
          {(() => {
            const allImages = car.images && car.images.length > 0 
              ? car.images 
              : car.image_url 
                ? [{ image_path: car.image_url.replace('http://localhost:5000', ''), id: 0 }] 
                : [];
            
            const currentImage = allImages[selectedImageIndex] || allImages[0];
            const imageUrl = currentImage 
              ? `${currentImage.image_path}`
              : null;
            
            if (imageUrl && allImages.length > 0) {
              return (
                <div>
                  <div className="relative mb-4 rounded-xl sm:rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                    <img
                      src={imageUrl}
                      alt={`${car.brand} ${car.model}`}
                      className="w-full h-[280px] sm:h-[380px] lg:h-[500px] object-contain rounded-xl sm:rounded-2xl"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/600x400?text=Нет+фото';
                      }}
                    />
                    {allImages.length > 1 && (
                      <>
                        {selectedImageIndex > 0 && (
                          <button
                            onClick={() => setSelectedImageIndex(selectedImageIndex - 1)}
                            className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-all"
                          >
                            <ArrowLeft size={20} />
                          </button>
                        )}
                        {selectedImageIndex < allImages.length - 1 && (
                          <button
                            onClick={() => setSelectedImageIndex(selectedImageIndex + 1)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-all rotate-180"
                          >
                            <ArrowLeft size={20} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  {allImages.length > 1 && (
                    <div className="grid grid-cols-4 gap-3">
                      {allImages.map((img, index) => (
                        <button
                          key={img.id || index}
                          onClick={() => setSelectedImageIndex(index)}
                          className={`relative overflow-hidden rounded-xl border-2 transition-all ${
                            selectedImageIndex === index
                              ? 'border-lime-500 dark:border-lime-400 ring-2 ring-lime-500/20'
                              : 'border-transparent hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          <img
                            src={`${img.image_path}`}
                            alt={`${car.brand} ${car.model} - фото ${index + 1}`}
                            className="w-full h-24 object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                          {selectedImageIndex === index && (
                            <div className="absolute inset-0 bg-lime-500/20"></div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            } else {
              return (
                <div className="w-full h-[280px] sm:h-[380px] lg:h-[500px] bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center">
                  <CarIcon size={80} className="text-gray-400 dark:text-gray-500 mb-4" />
                  <span className="text-lg text-gray-500 dark:text-gray-400 font-medium">Нет фото</span>
                </div>
              );
            }
          })()}
        </div>

        {/* Основная информация */}
        <div className="card-gradient p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
          {/* Заголовок и цена */}
          <div className="mb-6 sm:mb-8 pb-4 sm:pb-6 border-b border-gray-200 dark:border-gray-700">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 sm:mb-3 bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
              {car.brand} {car.model}
            </h1>
            {car.generation && (
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">Поколение: {car.generation}</p>
            )}
            <div className="flex items-center gap-4 flex-wrap">
              <span className={`px-4 py-2 rounded-xl text-sm font-semibold shadow-md ${getStatusColor(car.status)}`}>
                {car.status}
              </span>
              <span className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-lime-600 to-green-600 dark:from-lime-400 dark:to-green-400 bg-clip-text text-transparent">
                {car.price.toLocaleString()} ₽
              </span>
            </div>
          </div>

          {/* Характеристики */}
          <div className="mb-6 sm:mb-8">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">Характеристики</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                  <Calendar className="text-blue-600 dark:text-blue-400" size={22} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Год выпуска</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{car.year}</p>
                </div>
              </div>

              {car.mileage && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
                    <Gauge className="text-green-600 dark:text-green-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Пробег</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{car.mileage.toLocaleString()} км</p>
                  </div>
                </div>
              )}

              {car.engine_volume && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                    <Settings className="text-purple-600 dark:text-purple-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Двигатель</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {car.engine_volume} л{car.engine_power && ` • ${car.engine_power} л.с.`}
                    </p>
                  </div>
                </div>
              )}

              {car.fuel_type && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                    <Fuel className="text-orange-600 dark:text-orange-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Топливо</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{getFuelTypeLabel(car.fuel_type)}</p>
                  </div>
                </div>
              )}

              {car.transmission && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-cyan-100 dark:bg-cyan-900/30 rounded-xl">
                    <Wrench className="text-cyan-600 dark:text-cyan-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">КПП</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{getTransmissionLabel(car.transmission)}</p>
                  </div>
                </div>
              )}

              {car.drive_type && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-pink-100 dark:bg-pink-900/30 rounded-xl">
                    <Zap className="text-pink-600 dark:text-pink-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Привод</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{car.drive_type}</p>
                  </div>
                </div>
              )}

              {car.body_type && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl">
                    <CarIcon className="text-indigo-600 dark:text-indigo-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Тип кузова</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{car.body_type}</p>
                  </div>
                </div>
              )}

              {car.color && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-rose-100 dark:bg-rose-900/30 rounded-xl">
                    <Palette className="text-rose-600 dark:text-rose-400" size={22} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Цвет</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{car.color}</p>
                  </div>
                </div>
              )}

              {car.vin && (
                <div className="flex items-center gap-4 p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-xl">
                    <Hash className="text-gray-600 dark:text-gray-400" size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">VIN</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100 font-mono break-all">{car.vin}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Информация о продавце */}
          {car.seller_name && car.seller_id && (
            <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <div className="p-2 bg-lime-100 dark:bg-lime-900/30 rounded-lg">
                  <User className="text-lime-600 dark:text-lime-400" size={20} />
                </div>
                Продавец
              </h3>
              <button
                onClick={() => navigate(`/users/${car.seller_id}`)}
                className="w-full p-5 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-lime-500 dark:hover:border-lime-400 hover:shadow-lg transition-all duration-200 text-left"
              >
                <p className="text-xl font-bold text-lime-600 dark:text-lime-400 hover:text-lime-800 dark:hover:text-lime-300 mb-2">
                  {car.seller_name}
                </p>
                {car.seller_email && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-2">
                    <span>📧</span> {car.seller_email}
                  </p>
                )}
                {car.seller_phone && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <span>📞</span> {car.seller_phone}
                  </p>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {car.description && (
        <div className="card-gradient p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6 flex items-center gap-3">
            <div className="w-1 h-8 bg-gradient-to-b from-lime-500 to-green-600 rounded-full"></div>
            Описание
          </h2>
          <div className="prose prose-gray dark:prose-invert max-w-none">
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed text-lg">
              {car.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CarDetail;


