import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  change?: string;
  icon: LucideIcon;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'lime' | 'yellow' | 'red';
}

const colorClasses = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  purple: 'bg-purple-500',
  orange: 'bg-orange-500',
  lime: 'bg-lime-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
};

export const StatCard = ({ title, value, change, icon: Icon, color = 'lime' }: StatCardProps) => {
  return (
    <div className="stat-card animate-slide-up">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div className={`${colorClasses[color]} p-3 sm:p-4 rounded-xl shadow-lg`}>
          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        </div>
      </div>
      <h3 className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1 sm:mb-2 uppercase tracking-wide">
        {title}
      </h3>
      <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-1 sm:mb-2">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      {change && (
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium">{change}</p>
      )}
    </div>
  );
};
