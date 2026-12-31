import React from 'react';
import { FortuneSymbolKey } from '../types/ticket';

interface FortuneIconProps {
  symbol: FortuneSymbolKey;
  className?: string;
}

export const FortuneIcon: React.FC<FortuneIconProps> = ({ symbol, className = 'w-10 h-10' }) => {
  switch (symbol) {
    case 'ingot':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 28C12 25 14 23 17 23H22C23.5 17 27.2 14 32 14C36.8 14 40.5 17 42 23H47C50 23 52 25 52 28C52 38 45 48 32 48C19 48 12 38 12 28Z"
            fill="#F3B83F"
            stroke="#8A5600"
            strokeWidth="2.5"
          />
          <path
            d="M18 28C22 33 42 33 46 28"
            stroke="#FFE6A3"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="32" cy="22" rx="8" ry="5" fill="#FFDE7A" stroke="#8A5600" strokeWidth="1.8" />
        </svg>
      );
    case 'fu':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="44"
            height="44"
            rx="6"
            transform="rotate(45 32 32)"
            fill="#C91F28"
            stroke="#E5B85C"
            strokeWidth="3"
          />
          <text
            x="32"
            y="41"
            textAnchor="middle"
            fill="#FFE29A"
            fontSize="26"
            fontWeight="900"
            fontFamily="Noto Serif SC, serif"
          >
            福
          </text>
        </svg>
      );
    case 'koi':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 42C22 44 36 41 44 30C47 26 49 20 48 15C43 16 37 19 32 25C25 32 20 35 12 35C14 38 15 40 16 42Z"
            fill="#E84A2F"
            stroke="#7F1D14"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14 38L6 48L18 46L14 55L22 44"
            fill="#F38D62"
            stroke="#7F1D14"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M34 26C36 22 40 19 44 19"
            stroke="#FFE5B8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="43" cy="22" r="2.2" fill="#2A120A" />
          <path
            d="M27 33C30 33 32 35 32 38"
            stroke="#FFE5B8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <line x1="32" y1="6" x2="32" y2="14" stroke="#9B6B16" strokeWidth="3" strokeLinecap="round" />
          <rect x="24" y="13" width="16" height="5" rx="2" fill="#E5B85C" stroke="#7A520B" strokeWidth="1.8" />
          <ellipse cx="32" cy="32" rx="18" ry="15" fill="#D4282F" stroke="#7A1318" strokeWidth="2.4" />
          <ellipse cx="32" cy="32" rx="9" ry="15" stroke="#F4C76A" strokeWidth="1.8" />
          <line x1="32" y1="17" x2="32" y2="47" stroke="#F4C76A" strokeWidth="1.8" />
          <rect x="25" y="45" width="14" height="5" rx="2" fill="#E5B85C" stroke="#7A520B" strokeWidth="1.8" />
          <line x1="32" y1="50" x2="32" y2="59" stroke="#E5B85C" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'coin':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#E8B84A" stroke="#855808" strokeWidth="2.8" />
          <circle cx="32" cy="32" r="17" stroke="#FFE394" strokeWidth="1.8" strokeDasharray="3 3" />
          <rect x="24" y="24" width="16" height="16" rx="1.5" fill="#FBF8F1" stroke="#855808" strokeWidth="2.6" />
        </svg>
      );
    case 'envelope':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" rx="5" fill="#CF2229" stroke="#7F1419" strokeWidth="2.4" />
          <path d="M14 20C22 30 42 30 50 20" stroke="#F3C566" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="28" r="8" fill="#F2BE4E" stroke="#855808" strokeWidth="2" />
          <text
            x="32"
            y="32"
            textAnchor="middle"
            fill="#85171C"
            fontSize="11"
            fontWeight="800"
            fontFamily="Noto Serif SC, serif"
          >
            财
          </text>
        </svg>
      );
    case 'ruyi':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 48C22 40 30 34 38 24"
            stroke="#22855E"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M16 48C22 40 30 34 38 24"
            stroke="#6CD1A5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M32 18C30 12 37 8 43 11C49 8 56 14 52 21C55 26 49 32 43 29C38 33 30 28 32 22V18Z"
            fill="#289A6D"
            stroke="#104932"
            strokeWidth="2.2"
          />
          <circle cx="43" cy="20" r="4.5" fill="#F3C566" stroke="#855808" strokeWidth="1.6" />
          <circle cx="15" cy="49" r="5" fill="#289A6D" stroke="#104932" strokeWidth="2" />
        </svg>
      );
  }
};
