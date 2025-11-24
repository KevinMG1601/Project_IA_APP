import React from 'react';
import { Icon as IconifyIcon } from '@iconify/react';
import styled from 'styled-components';

interface IconProps {
  icon: string;
  size?: number | string;
  color?: string;
  className?: string;
  onClick?: () => void;
}

const StyledIcon = styled(IconifyIcon)<IconProps>`
  color: ${({ color, theme }) => color || theme.colors.text};
  width: ${({ size }) => typeof size === 'number' ? `${size}px` : size || '1.5rem'};
  height: ${({ size }) => typeof size === 'number' ? `${size}px` : size || '1.5rem'};
  cursor: ${({ onClick }) => onClick ? 'pointer' : 'default'};
  transition: color 0.2s ease;
  
  &:hover {
    color: ${({ color, theme, onClick }) => onClick ? theme.colors.primary : color || theme.colors.text};
  }
`;

export const Icon: React.FC<IconProps> = ({ 
  icon, 
  size = 24, 
  color, 
  className,
  onClick,
  ...props 
}) => (
  <StyledIcon 
    icon={icon} 
    size={size} 
    color={color} 
    className={className}
    onClick={onClick}
    {...props}
  />
);
