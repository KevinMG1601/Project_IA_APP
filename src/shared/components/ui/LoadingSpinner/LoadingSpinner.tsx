import React from 'react';
import styled, { keyframes, css } from 'styled-components';

const spin = keyframes`
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
`;

const pulse = keyframes`
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
`;

const StyledSpinner = styled.div<{ $size: number; $variant: 'spinner' | 'pulse' }>`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  
  ${({ $variant, theme }) => {
    if ($variant === 'spinner') {
      return css`
        border: 3px solid ${theme.colors.gray[200]};
        border-top: 3px solid ${theme.colors.primary};
        animation: ${spin} 1s linear infinite;
      `;
    } else {
      return css`
        background-color: ${theme.colors.primary};
        animation: ${pulse} 2s infinite;
      `;
    }
  }}
`;

interface LoadingSpinnerProps {
  size?: number;
  variant?: 'spinner' | 'pulse';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 40, 
  variant = 'spinner',
  className 
}) => (
  <StyledSpinner 
    $size={size} 
    $variant={variant} 
    className={className}
  />
);
