import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface InfoCardProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

export const InfoCard = ({ title, icon: Icon, children, className = '' }: InfoCardProps) => {
  return (
    <div className={`card-gradient p-4 sm:p-6 ${className}`}>
      <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 mb-4 sm:mb-6 flex items-center gap-2">
        {Icon && <Icon className="w-5 h-5 text-lime-600 dark:text-lime-400" />}
        {title}
      </h2>
      {children}
    </div>
  );
};
