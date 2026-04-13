export type AdminRole = 'super_admin' | 'marketer' | 'analyst' | 'technician';
export interface Admin {
  id: number;
  email: string;
  name: string;
  role: AdminRole;
  created_at?: string;
}

export type UserRole = 'buyer' | 'private_seller' | 'dealership' | 'car_dealership';
export type UserRoles = UserRole[];

export interface User {
  id: number;
  email: string;
  name: string;
  phone?: string;
  roles: string | UserRoles; // JSON string или массив
  avatar_url?: string;
  created_at: string;
  last_activity?: string;
  status: string;
  activity?: Activity[];
}

export interface CarImage {
  id: number;
  car_id: number;
  image_path: string;
  image_name?: string;
  is_primary: number;
  display_order: number;
  created_at?: string;
}

export interface Car {
  id: number;
  brand: string;
  model: string;
  generation?: string;
  year: number;
  price: number;
  mileage?: number;
  engine_volume?: number;
  engine_power?: number;
  fuel_type?: string;
  transmission?: string;
  drive_type?: string;
  body_type?: string;
  color?: string;
  vin?: string;
  status: string;
  description?: string;
  image_url?: string; // Для обратной совместимости
  images?: CarImage[];
  primary_image?: CarImage | null;
  seller_id?: number;
  seller_name?: string;
  seller_email?: string;
  seller_phone?: string;
  created_at: string;
  updated_at: string;
}

export type ActionType = 
  | 'view_listing' 
  | 'add_to_favorites' 
  | 'remove_from_favorites'
  | 'click_call'
  | 'view_brand'
  | 'view_model'
  | 'view_year'
  | 'view_generation'
  | 'search'
  | 'filter'
  | 'other';

export interface Activity {
  id: number;
  user_id?: number;
  action: string;
  action_type: ActionType;
  entity_type?: string; // 'car', 'brand', 'model', etc.
  entity_id?: number;
  details?: string;
  metadata?: string; // JSON string
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  user_name?: string;
  user_email?: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalCars: number;
  availableCars: number;
  soldCars?: number;
  moderationCars?: number;
  totalActivity: number;
  recentActivity?: number;
  recentUsers: number;
  recentCars: number;
}

export interface AnalyticsData {
  activityByDay: Array<{ date: string; count: number }>;
  popularActions: Array<{ action: string; count: number }>;
  newUsersByDay: Array<{ date: string; count: number }>;
}

export interface ConversionData {
  views: number;
  favorites: number;
  calls: number;
  conversionToFavorites: number;
  conversionToCalls: number;
  overallConversion: number;
}

export interface EngagementData {
  uniqueUsers: number;
  avgActionsPerUser: number;
  maxActions: number;
  minActions: number;
  highActivityUsers: number;
}

export interface TopSellingCar {
  id: number;
  brand: string;
  model: string;
  year: number;
  price: number;
  status: string;
  unique_viewers: number;
  views: number;
  favorites: number;
  calls: number;
}

export interface TimeAnalysis {
  hour: number;
  count: number;
}

export interface TrendsData {
  activityTrend: Array<{ date: string; count: number }>;
  usersTrend: Array<{ date: string; count: number }>;
  carsTrend: Array<{ date: string; count: number }>;
}

