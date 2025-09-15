import { useState, useEffect } from 'react';
import { optimizationApi } from './api';
import { OPT_MAX_COMBINATIONS_DEFAULT } from '@/shared/config/constants';

export const useOptimizationConfig = () => {
  const [maxCombinations, setMaxCombinations] = useState(OPT_MAX_COMBINATIONS_DEFAULT);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const config = await optimizationApi.getOptimizationConfig();
        setMaxCombinations(config.max_combinations);
      } catch (error) {
        console.warn('Failed to load optimization config:', error);
        // Keep default value
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, []);

  return {
    maxCombinations,
    isLoading
  };
};