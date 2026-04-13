import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

export const PageHeader = ({ title, description, icon: Icon }: PageHeaderProps) => {
  return (
    <div className="mb-6 sm:mb-8">
      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2 sm:gap-3">
        {Icon && <Icon className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-lime-600 dark:text-lime-400 flex-shrink-0" />}
        {title}
      </h1>
      {description && (
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">{description}</p>
      )}
    </div>
  );
};
