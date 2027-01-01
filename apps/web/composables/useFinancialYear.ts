import { computed } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { getCurrentFyStartYear, getFinancialYearOptions } from '~/utils/export-helpers';

export interface FinancialYearSetting {
  startMonth: number;
  activeStartYear: number | null;
  historyYears: number;
}

export function useFinancialYear() {
  const config = useRuntimeConfig();
  const authStore = useAuthStore();

  const fyConfig = useState<FinancialYearSetting>('financial_year_config', () => ({
    startMonth: 4,
    activeStartYear: null,
    historyYears: 5,
  }));
  const loaded = useState<boolean>('financial_year_config_loaded', () => false);

  async function loadFyConfig(force = false) {
    if (loaded.value && !force) return;
    const token = authStore.token || authStore.accessToken;
    if (!token) return;
    try {
      const res: any = await $fetch(`${config.public.apiBase}/settings`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });
      if (res?.financial_year) {
        fyConfig.value = {
          startMonth: Number(res.financial_year.startMonth) || 4,
          activeStartYear: res.financial_year.activeStartYear ? Number(res.financial_year.activeStartYear) : null,
          historyYears: Math.min(10, Math.max(1, Number(res.financial_year.historyYears) || 5)),
        };
      }
      loaded.value = true;
    } catch {
      // Fall back to defaults
    }
  }

  const fyOptions = computed(() =>
    getFinancialYearOptions(fyConfig.value.historyYears, new Date(), fyConfig.value.startMonth)
  );

  const defaultFyStartYear = computed(
    () => fyConfig.value.activeStartYear || getCurrentFyStartYear(new Date(), fyConfig.value.startMonth)
  );

  return {
    fyConfig,
    fyOptions,
    defaultFyStartYear,
    loadFyConfig,
  };
}

