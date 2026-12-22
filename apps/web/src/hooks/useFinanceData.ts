import { useCallback, useEffect, useState } from 'react';
import { getMockVibMaxData } from '../data/mockVibMax';
import {
  clearBridgeToken,
  fetchVibMaxDashboard,
  getSavedBridgeConfig,
  isForceMockMode,
  saveBridgeConfig,
} from '../services/financeApi';
import type { BridgeConfig, CardDashboardData } from '../types/finance';

export function useFinanceData() {
  const [cycle, setCycle] = useState<string>('2026-12');
  const [data, setData] = useState<CardDashboardData>(() => getMockVibMaxData('2026-12'));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [bridgeConfig, setBridgeConfig] = useState<BridgeConfig>(() => getSavedBridgeConfig());

  const loadData = useCallback(async (targetCycle: string, override?: BridgeConfig) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const result = await fetchVibMaxDashboard(targetCycle, override);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Lỗi đồng bộ Bridge';
      setSyncError(message);
      setData(getMockVibMaxData(targetCycle));
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(cycle);
  }, [cycle, loadData]);

  const connectLiveBridge = useCallback(
    async (nextConfig: BridgeConfig) => {
      saveBridgeConfig(nextConfig);
      setBridgeConfig(nextConfig);
      await loadData(cycle, nextConfig);
    },
    [cycle, loadData]
  );

  const switchToMockMode = useCallback(() => {
    clearBridgeToken();
    const updated = getSavedBridgeConfig();
    setBridgeConfig(updated);
    setSyncError(null);
    setData(getMockVibMaxData(cycle));
  }, [cycle]);

  return {
    cycle,
    setCycle,
    data,
    isSyncing,
    syncError,
    bridgeConfig,
    forceMock: isForceMockMode(),
    connectLiveBridge,
    switchToMockMode,
    refresh: () => loadData(cycle),
  };
}
