import { query, queryOne, run } from '../database';
import fs from 'fs';
import path from 'path';

// Генерация случайных данных
const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = <T>(array: T[]): T => array[Math.floor(Math.random() * array.length)];

// Русские имена и фамилии
const firstNamesMale = [
  'Александр', 'Дмитрий', 'Максим', 'Сергей', 'Андрей', 'Алексей', 'Артём', 'Илья', 'Кирилл', 'Михаил',
  'Никита', 'Роман', 'Егор', 'Арсений', 'Иван', 'Денис', 'Евгений', 'Тимур', 'Владислав', 'Павел',
  'Олег', 'Виктор', 'Николай', 'Григорий', 'Руслан'
];

const firstNamesFemale = [
  'Ирина', 'Елена', 'Мария', 'Анна', 'Ольга', 'Татьяна', 'Наталья', 'Екатерина', 'Светлана', 'Марина',
  'Юлия', 'Анастасия', 'Дарья', 'Виктория', 'Полина', 'София', 'Александра', 'Валерия', 'Ксения', 'Вероника'
];

const lastNamesMale = [
  'Иванов', 'Петров', 'Смирнов', 'Кузнецов', 'Попов', 'Соколов', 'Лебедев', 'Козлов', 'Новиков', 'Морозов',
  'Фёдоров', 'Волков', 'Алексеев', 'Семёнов', 'Егоров', 'Павлов', 'Степанов', 'Николаев', 'Орлов', 'Андреев',
  'Макаров', 'Никитин', 'Захаров', 'Зайцев', 'Соловьёв', 'Борисов', 'Яковлев', 'Григорьев', 'Романов', 'Воробьёв'
];

const lastNamesFemale = [
  'Иванова', 'Петрова', 'Смирнова', 'Кузнецова', 'Попова', 'Соколова', 'Лебедева', 'Козлова', 'Новикова', 'Морозова',
  'Фёдорова', 'Волкова', 'Алексеева', 'Семёнова', 'Егорова', 'Павлова', 'Степанова', 'Николаева', 'Орлова', 'Андреева'
];

const emailDomains = ['yandex.ru', 'mail.ru', 'gmail.com', 'rambler.ru', 'inbox.ru', 'bk.ru', 'list.ru'];

// Городские коды телефонов
const cityCodes: Record<string, string[]> = {
  'Москва': ['495', '499'], 'Санкт-Петербург': ['812'], 'Екатеринбург': ['343'],
  'Новосибирск': ['383'], 'Казань': ['843'], 'Нижний Новгород': ['831'],
  'Самара': ['846'], 'Челябинск': ['351'], 'Ростов-на-Дону': ['863'],
  'Краснодар': ['861'], 'Воронеж': ['473'], 'Уфа': ['347'],
};

// Каталог автомобилей с реалистичными характеристиками
const carCatalog: Record<string, { models: Record<string, { generations: string[], bodyType: string, engineVolumes: number[], powers: number[], transmissions: string[], drives: string[], priceMin: number, priceMax: number }> }> = {
  'Lada': {
    models: {
      'Granta': { generations: ['I Рестайлинг', 'II'], bodyType: 'Седан', engineVolumes: [1.6], powers: [87, 98, 106], transmissions: ['Механика', 'Автомат', 'Робот'], drives: ['Передний'], priceMin: 550000, priceMax: 950000 },
      'Vesta': { generations: ['I', 'I Рестайлинг', 'II'], bodyType: 'Седан', engineVolumes: [1.6, 1.8], powers: [106, 113, 122], transmissions: ['Механика', 'Вариатор', 'Робот'], drives: ['Передний'], priceMin: 850000, priceMax: 1600000 },
      'Vesta SW Cross': { generations: ['I', 'II'], bodyType: 'Универсал', engineVolumes: [1.6, 1.8], powers: [113, 122], transmissions: ['Механика', 'Вариатор'], drives: ['Передний'], priceMin: 1000000, priceMax: 1800000 },
      'XRAY Cross': { generations: ['I', 'I Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [1.6, 1.8], powers: [106, 113, 122], transmissions: ['Механика', 'Вариатор'], drives: ['Передний'], priceMin: 900000, priceMax: 1450000 },
      'Niva Travel': { generations: ['I'], bodyType: 'Внедорожник', engineVolumes: [1.7], powers: [80], transmissions: ['Механика'], drives: ['Полный'], priceMin: 850000, priceMax: 1250000 },
      'Niva Legend': { generations: ['I'], bodyType: 'Внедорожник', engineVolumes: [1.7], powers: [83], transmissions: ['Механика'], drives: ['Полный'], priceMin: 750000, priceMax: 1100000 },
    }
  },
  'Toyota': {
    models: {
      'Camry': { generations: ['XV70', 'XV70 Рестайлинг'], bodyType: 'Седан', engineVolumes: [2.0, 2.5, 3.5], powers: [150, 200, 249], transmissions: ['Автомат'], drives: ['Передний'], priceMin: 2200000, priceMax: 4200000 },
      'RAV4': { generations: ['V (XA50)'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [150, 199], transmissions: ['Вариатор', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 2500000, priceMax: 4500000 },
      'Corolla': { generations: ['XII (E210)'], bodyType: 'Седан', engineVolumes: [1.6, 2.0], powers: [122, 150], transmissions: ['Вариатор', 'Механика'], drives: ['Передний'], priceMin: 1800000, priceMax: 2800000 },
      'Land Cruiser 300': { generations: ['J300'], bodyType: 'Внедорожник', engineVolumes: [3.5, 4.0], powers: [249, 415], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 6500000, priceMax: 12000000 },
      'Land Cruiser Prado': { generations: ['J150 Рестайлинг 2'], bodyType: 'Внедорожник', engineVolumes: [2.7, 2.8, 4.0], powers: [163, 177, 249], transmissions: ['Автомат', 'Механика'], drives: ['Полный'], priceMin: 4000000, priceMax: 7500000 },
    }
  },
  'BMW': {
    models: {
      '3 серии': { generations: ['G20', 'G20 LCI'], bodyType: 'Седан', engineVolumes: [2.0, 3.0], powers: [184, 245, 374], transmissions: ['Автомат'], drives: ['Задний', 'Полный'], priceMin: 3200000, priceMax: 5800000 },
      '5 серии': { generations: ['G30', 'G30 LCI', 'G60'], bodyType: 'Седан', engineVolumes: [2.0, 3.0], powers: [184, 249, 340], transmissions: ['Автомат'], drives: ['Задний', 'Полный'], priceMin: 4200000, priceMax: 8500000 },
      'X3': { generations: ['G01', 'G01 LCI'], bodyType: 'Кроссовер', engineVolumes: [2.0, 3.0], powers: [184, 249, 360], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 3800000, priceMax: 6800000 },
      'X5': { generations: ['G05', 'G05 LCI'], bodyType: 'Внедорожник', engineVolumes: [3.0, 4.4], powers: [249, 340, 530], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 6000000, priceMax: 13000000 },
      'X7': { generations: ['G07', 'G07 LCI'], bodyType: 'Внедорожник', engineVolumes: [3.0, 4.4], powers: [340, 530], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 8500000, priceMax: 16000000 },
    }
  },
  'Mercedes-Benz': {
    models: {
      'C-Class': { generations: ['W205', 'W206'], bodyType: 'Седан', engineVolumes: [1.5, 2.0], powers: [170, 204, 258], transmissions: ['Автомат'], drives: ['Задний', 'Полный'], priceMin: 3000000, priceMax: 5500000 },
      'E-Class': { generations: ['W213', 'W213 Рестайлинг', 'W214'], bodyType: 'Седан', engineVolumes: [2.0, 3.0], powers: [197, 258, 367], transmissions: ['Автомат'], drives: ['Задний', 'Полный'], priceMin: 4500000, priceMax: 9500000 },
      'GLC': { generations: ['X253', 'X254'], bodyType: 'Кроссовер', engineVolumes: [2.0], powers: [197, 258, 320], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 4200000, priceMax: 7500000 },
      'GLE': { generations: ['V167'], bodyType: 'Внедорожник', engineVolumes: [2.5, 3.0], powers: [272, 330, 367], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 6500000, priceMax: 12000000 },
      'S-Class': { generations: ['W223'], bodyType: 'Седан', engineVolumes: [3.0, 4.0, 6.0], powers: [367, 503, 612], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 10000000, priceMax: 25000000 },
    }
  },
  'Hyundai': {
    models: {
      'Solaris': { generations: ['II', 'II Рестайлинг'], bodyType: 'Седан', engineVolumes: [1.4, 1.6], powers: [100, 123], transmissions: ['Механика', 'Автомат'], drives: ['Передний'], priceMin: 800000, priceMax: 1500000 },
      'Creta': { generations: ['II'], bodyType: 'Кроссовер', engineVolumes: [1.6, 2.0], powers: [123, 150], transmissions: ['Механика', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 1500000, priceMax: 2600000 },
      'Tucson': { generations: ['IV (NX4)'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [150, 180], transmissions: ['Автомат'], drives: ['Передний', 'Полный'], priceMin: 2200000, priceMax: 3800000 },
      'Santa Fe': { generations: ['IV Рестайлинг', 'V'], bodyType: 'Кроссовер', engineVolumes: [2.2, 2.5], powers: [200, 180], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 3000000, priceMax: 5200000 },
      'Sonata': { generations: ['VIII (DN8)'], bodyType: 'Седан', engineVolumes: [2.0, 2.5], powers: [150, 180], transmissions: ['Автомат'], drives: ['Передний'], priceMin: 2000000, priceMax: 3200000 },
    }
  },
  'Kia': {
    models: {
      'Rio': { generations: ['IV', 'IV Рестайлинг'], bodyType: 'Седан', engineVolumes: [1.4, 1.6], powers: [100, 123], transmissions: ['Механика', 'Автомат'], drives: ['Передний'], priceMin: 850000, priceMax: 1600000 },
      'Ceed': { generations: ['III', 'III Рестайлинг'], bodyType: 'Хэтчбек', engineVolumes: [1.6, 2.0], powers: [128, 150], transmissions: ['Механика', 'Автомат'], drives: ['Передний'], priceMin: 1400000, priceMax: 2200000 },
      'Sportage': { generations: ['V (NQ5)'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [150, 180], transmissions: ['Автомат'], drives: ['Передний', 'Полный'], priceMin: 2200000, priceMax: 3900000 },
      'Sorento': { generations: ['IV (MQ4)'], bodyType: 'Кроссовер', engineVolumes: [2.2, 2.5], powers: [200, 180], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 3200000, priceMax: 5000000 },
      'K5': { generations: ['III (DL3)'], bodyType: 'Седан', engineVolumes: [2.0, 2.5], powers: [150, 194], transmissions: ['Автомат'], drives: ['Передний'], priceMin: 2100000, priceMax: 3500000 },
      'Seltos': { generations: ['I'], bodyType: 'Кроссовер', engineVolumes: [1.6, 2.0], powers: [123, 150], transmissions: ['Вариатор', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 1600000, priceMax: 2500000 },
    }
  },
  'Volkswagen': {
    models: {
      'Polo': { generations: ['VI Рестайлинг', 'Liftback'], bodyType: 'Седан', engineVolumes: [1.6], powers: [90, 110], transmissions: ['Механика', 'Автомат'], drives: ['Передний'], priceMin: 900000, priceMax: 1700000 },
      'Tiguan': { generations: ['II', 'II Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [1.4, 2.0], powers: [150, 180, 220], transmissions: ['Автомат', 'Робот'], drives: ['Передний', 'Полный'], priceMin: 2300000, priceMax: 4200000 },
      'Touareg': { generations: ['III (CR)'], bodyType: 'Внедорожник', engineVolumes: [2.0, 3.0], powers: [249, 340], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 4500000, priceMax: 8000000 },
      'Passat': { generations: ['B8', 'B8 Рестайлинг'], bodyType: 'Седан', engineVolumes: [1.4, 2.0], powers: [150, 190], transmissions: ['Робот'], drives: ['Передний'], priceMin: 2000000, priceMax: 3200000 },
    }
  },
  'Nissan': {
    models: {
      'Qashqai': { generations: ['J11 Рестайлинг', 'J12'], bodyType: 'Кроссовер', engineVolumes: [2.0], powers: [144, 150], transmissions: ['Вариатор'], drives: ['Передний', 'Полный'], priceMin: 1800000, priceMax: 3200000 },
      'X-Trail': { generations: ['T32 Рестайлинг', 'T33'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [144, 181], transmissions: ['Вариатор'], drives: ['Передний', 'Полный'], priceMin: 2200000, priceMax: 3800000 },
      'Patrol': { generations: ['Y62 Рестайлинг'], bodyType: 'Внедорожник', engineVolumes: [5.6], powers: [405], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 6000000, priceMax: 10000000 },
    }
  },
  'Skoda': {
    models: {
      'Octavia': { generations: ['III Рестайлинг', 'IV'], bodyType: 'Седан', engineVolumes: [1.4, 1.6, 2.0], powers: [110, 150, 190], transmissions: ['Механика', 'Робот', 'Автомат'], drives: ['Передний'], priceMin: 1500000, priceMax: 3000000 },
      'Rapid': { generations: ['II'], bodyType: 'Седан', engineVolumes: [1.6], powers: [90, 110], transmissions: ['Механика', 'Автомат'], drives: ['Передний'], priceMin: 1000000, priceMax: 1700000 },
      'Kodiaq': { generations: ['I', 'I Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [1.4, 2.0], powers: [150, 180], transmissions: ['Робот'], drives: ['Передний', 'Полный'], priceMin: 2500000, priceMax: 4000000 },
    }
  },
  'Audi': {
    models: {
      'A4': { generations: ['B9', 'B9 Рестайлинг'], bodyType: 'Седан', engineVolumes: [2.0], powers: [150, 190, 249], transmissions: ['Робот'], drives: ['Передний', 'Полный'], priceMin: 2800000, priceMax: 4500000 },
      'A6': { generations: ['C8'], bodyType: 'Седан', engineVolumes: [2.0, 3.0], powers: [204, 245, 340], transmissions: ['Робот'], drives: ['Передний', 'Полный'], priceMin: 4000000, priceMax: 7500000 },
      'Q5': { generations: ['FY', 'FY Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [2.0], powers: [204, 249], transmissions: ['Робот'], drives: ['Полный'], priceMin: 3800000, priceMax: 6000000 },
      'Q7': { generations: ['4M Рестайлинг'], bodyType: 'Внедорожник', engineVolumes: [2.0, 3.0], powers: [249, 340], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 5500000, priceMax: 9500000 },
      'Q8': { generations: ['I'], bodyType: 'Кроссовер', engineVolumes: [3.0], powers: [340, 476], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 7000000, priceMax: 12000000 },
    }
  },
  'Lexus': {
    models: {
      'RX': { generations: ['V (AL30)'], bodyType: 'Кроссовер', engineVolumes: [2.4, 2.5], powers: [275, 250], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 5500000, priceMax: 9000000 },
      'NX': { generations: ['II (AZ20)'], bodyType: 'Кроссовер', engineVolumes: [2.4, 2.5], powers: [275, 244], transmissions: ['Автомат'], drives: ['Полный', 'Передний'], priceMin: 4200000, priceMax: 7000000 },
      'LX': { generations: ['IV (J300)'], bodyType: 'Внедорожник', engineVolumes: [3.5], powers: [415], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 10000000, priceMax: 18000000 },
      'ES': { generations: ['VII (XV70)'], bodyType: 'Седан', engineVolumes: [2.5, 3.5], powers: [200, 249], transmissions: ['Автомат'], drives: ['Передний'], priceMin: 4000000, priceMax: 6500000 },
    }
  },
  'Mazda': {
    models: {
      'CX-5': { generations: ['II', 'II Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [150, 194], transmissions: ['Автомат', 'Механика'], drives: ['Передний', 'Полный'], priceMin: 2200000, priceMax: 3800000 },
      '6': { generations: ['III Рестайлинг 2'], bodyType: 'Седан', engineVolumes: [2.0, 2.5], powers: [150, 194], transmissions: ['Автомат', 'Механика'], drives: ['Передний'], priceMin: 1800000, priceMax: 3000000 },
      'CX-9': { generations: ['II Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [2.5], powers: [231], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 3500000, priceMax: 5500000 },
    }
  },
  'Volvo': {
    models: {
      'XC60': { generations: ['II', 'II Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [2.0], powers: [190, 249, 300], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 3800000, priceMax: 6500000 },
      'XC90': { generations: ['II Рестайлинг'], bodyType: 'Внедорожник', engineVolumes: [2.0], powers: [249, 300, 390], transmissions: ['Автомат'], drives: ['Полный'], priceMin: 5500000, priceMax: 9000000 },
      'S60': { generations: ['III'], bodyType: 'Седан', engineVolumes: [2.0], powers: [190, 249], transmissions: ['Автомат'], drives: ['Передний', 'Полный'], priceMin: 3200000, priceMax: 5000000 },
    }
  },
  'Subaru': {
    models: {
      'Forester': { generations: ['V (SK)'], bodyType: 'Кроссовер', engineVolumes: [2.0, 2.5], powers: [150, 185], transmissions: ['Вариатор'], drives: ['Полный'], priceMin: 2800000, priceMax: 4200000 },
      'Outback': { generations: ['VI'], bodyType: 'Универсал', engineVolumes: [2.5], powers: [185], transmissions: ['Вариатор'], drives: ['Полный'], priceMin: 3200000, priceMax: 4800000 },
    }
  },
  'Renault': {
    models: {
      'Duster': { generations: ['II'], bodyType: 'Кроссовер', engineVolumes: [1.6, 2.0], powers: [114, 143], transmissions: ['Механика', 'Вариатор', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 1300000, priceMax: 2200000 },
      'Arkana': { generations: ['I'], bodyType: 'Кроссовер', engineVolumes: [1.3, 1.6], powers: [114, 150], transmissions: ['Вариатор', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 1600000, priceMax: 2500000 },
      'Kaptur': { generations: ['I Рестайлинг'], bodyType: 'Кроссовер', engineVolumes: [1.6, 2.0], powers: [114, 143], transmissions: ['Вариатор', 'Автомат'], drives: ['Передний', 'Полный'], priceMin: 1400000, priceMax: 2100000 },
    }
  },
};

// Цвета
const colors = [
  'Чёрный', 'Белый', 'Серебристый', 'Серый', 'Тёмно-синий', 'Синий', 'Красный',
  'Бордовый', 'Коричневый', 'Бежевый', 'Зелёный', 'Оранжевый', 'Белый перламутр'
];

const statuses = ['На продаже', 'На продаже', 'На продаже', 'На продаже', 'На продаже', 'На модерации', 'Продано', 'Архив'];

// Описания автомобилей
const descriptionTemplates = [
  (b: string, m: string, y: number) =>
    `${b} ${m} ${y} года в отличном состоянии. Один владелец по ПТС. Вся сервисная история у официального дилера. Без ДТП — проверено по базам. Шины зимние + летние на дисках. Сигнализация с автозапуском. Готов к любым проверкам.`,
  (b: string, m: string, y: number) =>
    `Продаю свой ${b} ${m} ${y}. Покупался новым в салоне. Все ТО строго по регламенту. Не такси, не каршеринг. Кузов без подкрасов. Салон кожаный, без повреждений. Два комплекта ключей. Торг при осмотре.`,
  (b: string, m: string, y: number) =>
    `${b} ${m} в идеальном техническом состоянии. Максимальная комплектация: навигация, камера 360°, подогрев всех сидений, LED-оптика. Пробег оригинальный, подтверждён записями в сервисной книжке.`,
  (b: string, m: string, y: number) =>
    `Ухоженный ${b} ${m} ${y} г.в. Гаражное хранение. Без коррозии и сколов. Двигатель и коробка работают безупречно. Подвеска перебрана. Масло меняю каждые 7000 км. Возможна проверка в любом сервисе.`,
  (b: string, m: string, y: number) =>
    `${b} ${m} — надёжный автомобиль для семьи. Вместительный багажник, экономичный расход. Все стёкла родные, кузов в заводской краске. ПТС оригинал. Мультимедиа с Apple CarPlay / Android Auto.`,
  (b: string, m: string, y: number) =>
    `Срочная продажа! ${b} ${m} ${y}. В связи с переездом. Автомобиль в прекрасном состоянии. Полная комплектация. Не бит, не крашен. Юридически чист, без залогов и ограничений. Торг уместен.`,
  (b: string, m: string, y: number) =>
    `${b} ${m} в максимальной комплектации. Кожаный салон, панорамная крыша, адаптивные фары, система помощи при парковке. Пробег 100% оригинал. Состояние на 5+. Два комплекта резины.`,
  (b: string, m: string, y: number) =>
    `Продажа от первого владельца. ${b} ${m} ${y} года выпуска. Все ТО по книжке. Не курили в салоне. Детских кресел не было. Состояние нового авто. Обмен не интересует.`,
];

// Автосалоны
const dealershipData = [
  { name: 'Автосалон "Премиум Авто"', email: 'info@premium-auto.ru', phone: '+7 (495) 123-45-67' },
  { name: 'АвтоЦентр "МоторСити"', email: 'sales@motorcity.ru', phone: '+7 (495) 234-56-78' },
  { name: 'Автосалон "Драйв Моторс"', email: 'manager@drive-motors.ru', phone: '+7 (495) 345-67-89' },
  { name: 'АвтоЦентр "Столица"', email: 'info@stolitsa-auto.ru', phone: '+7 (499) 456-78-90' },
  { name: 'Автохаус "Элит Кар"', email: 'sales@elitcar.ru', phone: '+7 (812) 567-89-01' },
  { name: 'Автосалон "ВостокАвто"', email: 'info@vostok-auto.ru', phone: '+7 (343) 678-90-12' },
  { name: 'АвтоЦентр "Юг Моторс"', email: 'sales@yug-motors.ru', phone: '+7 (863) 789-01-23' },
  { name: 'Дилерский центр "АвтоЛайн"', email: 'info@autoline.ru', phone: '+7 (843) 890-12-34' },
];

// Маппинг действий
const actionTypesMap: Record<string, { actionType: string; actionName: string }> = {
  'view_listing': { actionType: 'view_listing', actionName: 'Просмотр объявления' },
  'view_brand': { actionType: 'view_brand', actionName: 'Просмотр марки' },
  'view_model': { actionType: 'view_model', actionName: 'Просмотр модели' },
  'view_year': { actionType: 'view_year', actionName: 'Просмотр года' },
  'view_generation': { actionType: 'view_generation', actionName: 'Просмотр поколения' },
  'add_to_favorites': { actionType: 'add_to_favorites', actionName: 'Добавлено в избранное' },
  'remove_from_favorites': { actionType: 'remove_from_favorites', actionName: 'Удалено из избранного' },
  'click_call': { actionType: 'click_call', actionName: 'Клик на "Позвонить"' },
  'click_message': { actionType: 'click_message', actionName: 'Клик на "Написать"' },
  'search': { actionType: 'search', actionName: 'Поиск' },
  'filter': { actionType: 'filter', actionName: 'Применение фильтра' },
  'view_profile': { actionType: 'view_profile', actionName: 'Просмотр профиля' }
};
const actionTypes = Object.keys(actionTypesMap);

// Утилиты
const transliterate = (text: string): string => {
  const map: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
    'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
    'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
    'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
  };
  return text.split('').map(c => map[c.toLowerCase()] || c).join('').toLowerCase().replace(/[^a-z0-9]/g, '');
};

const generateEmail = (firstName: string, lastName: string, index: number): string => {
  const f = transliterate(firstName);
  const l = transliterate(lastName);
  const d = randomItem(emailDomains);
  const variants = [
    `${f}.${l}@${d}`, `${l}.${f}@${d}`, `${f}${randomInt(10, 99)}@${d}`,
    `${l}${randomInt(1, 999)}@${d}`, `${f}_${l}@${d}`, `${f}${l}${index}@${d}`
  ];
  return randomItem(variants);
};

const generatePhone = (): string => {
  const city = randomItem(Object.keys(cityCodes));
  const code = randomItem(cityCodes[city]);
  return `+7 (${code}) ${randomInt(100, 999)}-${String(randomInt(0, 99)).padStart(2, '0')}-${String(randomInt(0, 99)).padStart(2, '0')}`;
};

const generateVin = (): string => {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  return Array.from({ length: 17 }, () => chars[randomInt(0, chars.length - 1)]).join('');
};

// Генерация SVG-изображения автомобиля (цветная заглушка в стиле бренда)
const createCarImage = (brand: string, model: string, carId: number, index: number): string | null => {
  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const filename = `car_${carId}_${index}_${Date.now()}.svg`;
  const filePath = path.join(uploadsDir, filename);

  const brandColors: Record<string, [string, string]> = {
    'Lada': ['#c0392b', '#e74c3c'], 'Toyota': ['#8b0000', '#cc0000'], 'BMW': ['#003d7a', '#0066b1'],
    'Mercedes-Benz': ['#1a1a1a', '#444444'], 'Audi': ['#8b0a20', '#bb0a30'], 'Volkswagen': ['#001030', '#001e50'],
    'Hyundai': ['#001a3e', '#002c5f'], 'Kia': ['#030d16', '#05141f'], 'Nissan': ['#800020', '#c3002f'],
    'Skoda': ['#2d7a17', '#4ba82e'], 'Lexus': ['#0d0d1a', '#1a1a2e'], 'Mazda': ['#5a0000', '#910000'],
    'Volvo': ['#001830', '#003057'], 'Subaru': ['#002050', '#013b7a'], 'Renault': ['#e6b800', '#ffcc00'],
  };
  const [c1, c2] = brandColors[brand] || ['#1a2530', '#2c3e50'];
  const txtColor = brand === 'Renault' ? '#333' : '#fff';

  // Силуэт автомобиля SVG path
  const carSilhouette = index === 0
    ? `<path d="M180 380 Q200 340 260 330 L310 300 Q340 280 380 275 L500 275 Q540 278 560 300 L590 330 Q640 340 660 380 Z" fill="${txtColor}15" stroke="${txtColor}30" stroke-width="2"/>`
    : `<rect x="200" y="300" width="400" height="60" rx="20" fill="${txtColor}10" stroke="${txtColor}20" stroke-width="1"/>`;

  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg${carId}_${index}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${c1}" />
      <stop offset="100%" style="stop-color:${c2}" />
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg${carId}_${index})"/>
  ${carSilhouette}
  <text x="400" y="220" font-family="Arial,sans-serif" font-size="52" font-weight="bold" fill="${txtColor}" text-anchor="middle" opacity="0.95">${brand}</text>
  <text x="400" y="280" font-family="Arial,sans-serif" font-size="36" fill="${txtColor}" text-anchor="middle" opacity="0.8">${model}</text>
  <line x1="300" y1="420" x2="500" y2="420" stroke="${txtColor}" stroke-width="2" opacity="0.2"/>
  <text x="400" y="460" font-family="Arial,sans-serif" font-size="18" fill="${txtColor}" text-anchor="middle" opacity="0.4">ВРУМ.RU</text>
  <text x="400" y="490" font-family="Arial,sans-serif" font-size="14" fill="${txtColor}" text-anchor="middle" opacity="0.3">Фото ${index + 1}</text>
</svg>`;

  fs.writeFileSync(filePath, svgContent, 'utf-8');
  return `/uploads/${filename}`;
};

// Генерация активности пользователей
const generateActivity = async (userIds: number[], carIds: number[]) => {
  const allBrands = Object.keys(carCatalog);
  const daysAgo = 90;
  let activityCount = 0;

  for (let day = 0; day < daysAgo; day++) {
    const date = new Date();
    date.setDate(date.getDate() - day);
    const dateStr = date.toISOString().split('T')[0];
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const activitiesPerDay = isWeekend ? randomInt(15, 45) : randomInt(25, 70);

    for (let i = 0; i < activitiesPerDay; i++) {
      const userId = randomItem(userIds);
      const actionKey = randomItem(actionTypes);
      const actionInfo = actionTypesMap[actionKey];
      const actionType = actionInfo.actionType;
      let entityType: string | null = null;
      let entityId: number | null = null;
      let metadata: string | null = null;
      let action: string = actionInfo.actionName;

      if (['view_listing', 'add_to_favorites', 'remove_from_favorites', 'click_call', 'click_message'].includes(actionType)) {
        entityType = 'car';
        entityId = randomItem(carIds);
        const car = await queryOne('SELECT brand, model FROM cars WHERE id = ?', [entityId]);
        if (car) {
          const labels: Record<string, string> = {
            'view_listing': 'Просмотр объявления', 'add_to_favorites': 'Добавлено в избранное',
            'remove_from_favorites': 'Удалено из избранного', 'click_call': 'Клик на "Позвонить"',
            'click_message': 'Клик на "Написать"',
          };
          action = `${labels[actionType]}: ${car.brand} ${car.model}`;
          metadata = JSON.stringify({ brand: car.brand, model: car.model });
        }
      } else if (actionType === 'view_brand') {
        const brand = randomItem(allBrands);
        metadata = JSON.stringify({ brand });
        action = `Просмотр марки: ${brand}`;
      } else if (actionType === 'view_model') {
        const brand = randomItem(allBrands);
        const model = randomItem(Object.keys(carCatalog[brand].models));
        metadata = JSON.stringify({ brand, model });
        action = `Просмотр модели: ${brand} ${model}`;
      } else if (actionType === 'search') {
        const terms = [
          'седан до 1.5 млн', 'автомат бензин', 'кроссовер полный привод', 'до 2 млн 2022',
          'BMW 3 серии', 'Toyota RAV4', 'Hyundai Solaris', 'Lada Vesta', 'внедорожник автомат',
          'дизель кроссовер', 'Kia Sportage', 'Mercedes E-Class', 'Audi Q5 полный привод',
          'Lexus RX', 'Volkswagen Tiguan', 'Mazda CX-5', 'Volvo XC60',
        ];
        const term = randomItem(terms);
        metadata = JSON.stringify({ query: term });
        action = `Поиск: "${term}"`;
      } else if (actionType === 'filter') {
        const filters = [
          { type: 'Цена', value: 'до 1 500 000' }, { type: 'Цена', value: '1 500 000 — 3 000 000' },
          { type: 'Цена', value: '3 000 000 — 5 000 000' }, { type: 'Цена', value: 'от 5 000 000' },
          { type: 'Год', value: '2023–2024' }, { type: 'Год', value: '2021–2022' },
          { type: 'Марка', value: 'Toyota' }, { type: 'Марка', value: 'BMW' },
          { type: 'КПП', value: 'Автомат' }, { type: 'Привод', value: 'Полный' },
          { type: 'Кузов', value: 'Кроссовер' }, { type: 'Кузов', value: 'Седан' },
        ];
        const f = randomItem(filters);
        metadata = JSON.stringify({ filter: f.type, value: f.value });
        action = `Применение фильтра: ${f.type} = ${f.value}`;
      } else if (actionType === 'view_profile') {
        entityType = 'user';
        entityId = randomItem(userIds);
        action = 'Просмотр профиля';
      } else if (actionType === 'view_year') {
        const yr = randomInt(2020, 2024);
        metadata = JSON.stringify({ year: yr });
        action = `Просмотр года: ${yr}`;
      } else if (actionType === 'view_generation') {
        const brand = randomItem(allBrands);
        const modelName = randomItem(Object.keys(carCatalog[brand].models));
        const gen = randomItem(carCatalog[brand].models[modelName].generations);
        metadata = JSON.stringify({ brand, generation: gen });
        action = `Просмотр поколения: ${brand} ${gen}`;
      }

      const hour = randomInt(7, 23);
      const createdAt = `${dateStr} ${String(hour).padStart(2, '0')}:${String(randomInt(0, 59)).padStart(2, '0')}:${String(randomInt(0, 59)).padStart(2, '0')}`;

      await run(
        `INSERT INTO user_activity (user_id, action, action_type, entity_type, entity_id, metadata, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, action, actionType, entityType, entityId, metadata,
          `${randomItem(['178', '95', '188', '213', '37', '46', '62', '77', '109', '176'])}.${randomInt(0, 255)}.${randomInt(1, 254)}.${randomInt(1, 254)}`,
          randomItem([
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
            'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
          ]),
          createdAt
        ]
      );
      activityCount++;
    }
  }

  console.log(`✅ Создано ${activityCount} записей активности за ${daysAgo} дней`);
};

export const seedDatabase = async (force: boolean = false) => {
  try {
    console.log('🌱 Начало заполнения базы данных тестовыми данными...');

    const existingUsers = await queryOne('SELECT COUNT(*) as count FROM users');
    const existingCars = await queryOne('SELECT COUNT(*) as count FROM cars');
    const existingActivity = await queryOne('SELECT COUNT(*) as count FROM user_activity');

    if (force) {
      console.log('🔄 Принудительное заполнение: очистка существующих данных...');
      await run('DELETE FROM user_activity');
      await run('DELETE FROM car_images');
      await run('DELETE FROM cars');
      await run('DELETE FROM users WHERE email != ?', ['admin@vrum.ru']);
      // Очищаем старые изображения
      const uploadsDir = path.join(__dirname, '../../uploads');
      if (fs.existsSync(uploadsDir)) {
        const files = fs.readdirSync(uploadsDir).filter(f => f.startsWith('car_') && f.endsWith('.svg'));
        files.forEach(f => { try { fs.unlinkSync(path.join(uploadsDir, f)); } catch {} });
      }
      console.log('✅ Данные очищены');
    } else {
      if ((existingUsers?.count || 0) > 0 && (existingCars?.count || 0) > 0 && (existingActivity?.count || 0) === 0) {
        console.log('⚠️ Есть пользователи и авто, но нет активности. Добавляем...');
        const users = await query('SELECT id FROM users') || [];
        const cars = await query('SELECT id FROM cars') || [];
        if (users.length > 0 && cars.length > 0) {
          await generateActivity(users.map((u: any) => u.id), cars.map((c: any) => c.id));
        }
        return;
      }
      if ((existingUsers?.count || 0) > 0 || (existingCars?.count || 0) > 0) {
        console.log('⚠️ В базе уже есть данные. Используйте force=true для перезаписи.');
        return;
      }
    }

    // ===== СОЗДАНИЕ ПОЛЬЗОВАТЕЛЕЙ =====
    console.log('👥 Создание пользователей...');
    const userIds: number[] = [];
    const sellerIds: number[] = [];
    const usedEmails = new Set<string>();

    // Покупатели (20)
    for (let i = 0; i < 20; i++) {
      const isFemale = Math.random() > 0.55;
      const firstName = isFemale ? randomItem(firstNamesFemale) : randomItem(firstNamesMale);
      const lastName = isFemale ? randomItem(lastNamesFemale) : randomItem(lastNamesMale);
      let email = generateEmail(firstName, lastName, i);
      while (usedEmails.has(email)) email = generateEmail(firstName, lastName, i + randomInt(100, 999));
      usedEmails.add(email);
      const daysAgo = randomInt(1, 180);
      const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      const result = await run(
        `INSERT INTO users (email, name, phone, roles, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [email, `${firstName} ${lastName}`, generatePhone(), '["buyer"]', 'Активен', createdAt]
      );
      userIds.push(result.lastID);
    }

    // Частные продавцы (12)
    for (let i = 0; i < 12; i++) {
      const isFemale = Math.random() > 0.7;
      const firstName = isFemale ? randomItem(firstNamesFemale) : randomItem(firstNamesMale);
      const lastName = isFemale ? randomItem(lastNamesFemale) : randomItem(lastNamesMale);
      let email = generateEmail(firstName, lastName, 20 + i);
      while (usedEmails.has(email)) email = generateEmail(firstName, lastName, 20 + i + randomInt(100, 999));
      usedEmails.add(email);
      const daysAgo = randomInt(10, 300);
      const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      const result = await run(
        `INSERT INTO users (email, name, phone, roles, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [email, `${firstName} ${lastName}`, generatePhone(), '["buyer","private_seller"]', 'Активен', createdAt]
      );
      userIds.push(result.lastID);
      sellerIds.push(result.lastID);
    }

    // Автодилеры (8)
    for (const d of dealershipData) {
      const daysAgo = randomInt(30, 365);
      const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString().replace('T', ' ').slice(0, 19);
      const result = await run(
        `INSERT INTO users (email, name, phone, roles, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [d.email, d.name, d.phone, '["car_dealership"]', 'Активен', createdAt]
      );
      userIds.push(result.lastID);
      sellerIds.push(result.lastID);
    }

    console.log(`✅ Создано ${userIds.length} пользователей (20 покупателей, 12 частных продавцов, ${dealershipData.length} автодилеров)`);

    // ===== СОЗДАНИЕ АВТОМОБИЛЕЙ =====
    console.log('🚗 Создание автомобилей...');
    const carIds: number[] = [];
    const allBrands = Object.keys(carCatalog);

    const carsToCreate: { brand: string; model: string }[] = [];
    // Популярные марки — больше объявлений
    const popularBrands = ['Lada', 'Toyota', 'Hyundai', 'Kia', 'Volkswagen', 'BMW', 'Mercedes-Benz'];
    for (const brand of popularBrands) {
      const brandModels = Object.keys(carCatalog[brand].models);
      const count = randomInt(3, 6);
      for (let i = 0; i < count; i++) {
        carsToCreate.push({ brand, model: randomItem(brandModels) });
      }
    }
    for (const brand of allBrands.filter(b => !popularBrands.includes(b))) {
      const brandModels = Object.keys(carCatalog[brand].models);
      const count = randomInt(1, 3);
      for (let i = 0; i < count; i++) {
        carsToCreate.push({ brand, model: randomItem(brandModels) });
      }
    }

    for (const { brand, model } of carsToCreate) {
      const spec = carCatalog[brand].models[model];
      const year = randomInt(2019, 2024);
      const mileage = year >= 2024 ? randomInt(0, 15000) : year >= 2023 ? randomInt(5000, 45000) : year >= 2022 ? randomInt(15000, 80000) : randomInt(30000, 160000);
      const yearFactor = 1 - (2024 - year) * 0.08;
      const mileageFactor = 1 - (mileage / 200000) * 0.3;
      const rawPrice = randomInt(spec.priceMin, spec.priceMax) * yearFactor * mileageFactor;
      const price = Math.round(rawPrice / 10000) * 10000;
      const engineVolume = randomItem(spec.engineVolumes);
      const enginePower = randomItem(spec.powers);
      const transmission = randomItem(spec.transmissions);
      const drive = randomItem(spec.drives);
      const generation = randomItem(spec.generations);
      const color = randomItem(colors);
      const status = randomItem(statuses);
      const sellerId = randomItem(sellerIds);
      const descFn = randomItem(descriptionTemplates);
      const description = descFn(brand, model, year);
      const fuelType = engineVolume >= 3.5 && Math.random() > 0.7 ? 'Дизель' : (year >= 2022 && Math.random() > 0.85 ? 'Гибрид' : 'Бензин');
      const daysAgoCreated = randomInt(0, 120);
      const createdAt = new Date(Date.now() - daysAgoCreated * 86400000).toISOString().replace('T', ' ').slice(0, 19);

      const result = await run(
        `INSERT INTO cars (brand, model, generation, year, price, mileage, engine_volume, engine_power, fuel_type, transmission, drive_type, body_type, color, vin, status, description, seller_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [brand, model, generation, year, price, mileage, engineVolume, enginePower, fuelType, transmission, drive, spec.bodyType, color, generateVin(), status, description, sellerId, createdAt]
      );
      carIds.push(result.lastID);
    }
    console.log(`✅ Создано ${carIds.length} автомобилей`);

    // ===== СОЗДАНИЕ ИЗОБРАЖЕНИЙ =====
    console.log('🖼️  Создание изображений для автомобилей...');
    let imageCount = 0;
    for (const carId of carIds) {
      const car = await queryOne('SELECT brand, model FROM cars WHERE id = ?', [carId]);
      if (!car) continue;
      const numImages = randomInt(1, 3);
      for (let i = 0; i < numImages; i++) {
        const imagePath = createCarImage(car.brand, car.model, carId, i);
        if (imagePath) {
          await run(
            `INSERT INTO car_images (car_id, image_path, image_name, is_primary, display_order) VALUES (?, ?, ?, ?, ?)`,
            [carId, imagePath, `${car.brand}_${car.model}_${i + 1}.svg`, i === 0 ? 1 : 0, i]
          );
          imageCount++;
        }
      }
    }
    console.log(`✅ Создано ${imageCount} изображений`);

    // ===== СОЗДАНИЕ АКТИВНОСТИ =====
    console.log('📊 Создание активности пользователей (90 дней)...');
    await generateActivity(userIds, carIds);

    console.log('');
    console.log('🎉 База данных успешно заполнена реалистичными тестовыми данными!');
    console.log(`   👥 ${userIds.length} пользователей`);
    console.log(`   🚗 ${carIds.length} автомобилей`);
    console.log(`   🖼️  ${imageCount} изображений`);
    console.log('');
  } catch (error: any) {
    console.error('❌ Ошибка при заполнении базы данных:', error);
    throw error;
  }
};
