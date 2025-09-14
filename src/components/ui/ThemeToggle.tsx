import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from './button';
import { useTheme } from '../../contexts/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className="relative w-10 h-10 rounded-full transition-all duration-300 hover:scale-110 group"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      <Sun 
        className={`h-5 w-5 transition-all duration-300 ${
          theme === 'dark' 
            ? 'rotate-0 scale-100 text-yellow-400' 
            : 'rotate-90 scale-0 text-gray-400'
        }`} 
      />
      <Moon 
        className={`absolute h-5 w-5 transition-all duration-300 ${
          theme === 'light' 
            ? 'rotate-0 scale-100 text-blue-400' 
            : 'rotate-90 scale-0 text-gray-400'
        }`} 
      />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};
