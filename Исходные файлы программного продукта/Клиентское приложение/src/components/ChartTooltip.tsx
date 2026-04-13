import { useTheme } from '../contexts/ThemeContext';

interface ChartTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  formatter?: (value: any, name: string) => [string, string];
}

export const ChartTooltip = ({ active, payload, label, formatter }: ChartTooltipProps) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  if (active && payload && payload.length) {
    return (
      <div
        className={`rounded-lg shadow-lg border p-3 ${
          isDark
            ? 'bg-gray-800 border-gray-700 text-gray-100'
            : 'bg-white border-gray-200 text-gray-900'
        }`}
      >
        <p className={`font-semibold mb-2 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
          {label}
        </p>
        {payload.map((entry: any, index: number) => {
          const [value, name] = formatter
            ? formatter(entry.value, entry.name || entry.dataKey)
            : [entry.value, entry.name || entry.dataKey];
          return (
            <p
              key={index}
              className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}
              style={{ color: entry.color }}
            >
              {name}: <span className="font-bold">{value}</span>
            </p>
          );
        })}
      </div>
    );
  }

  return null;
};



