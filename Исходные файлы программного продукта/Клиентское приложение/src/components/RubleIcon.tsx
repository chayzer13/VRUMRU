import React from 'react';

interface RubleIconProps {
  className?: string;
  size?: number;
}

export const RubleIcon: React.FC<RubleIconProps> = ({ className = '', size = 24 }) => {
  return (
    <span className={className} style={{ fontSize: `${size}px`, lineHeight: 1 }}>
      ₽
    </span>
  );
};

