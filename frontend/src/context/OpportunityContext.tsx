import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  Opportunity,
  OpportunityCreateInput,
  OpportunityUpdateInput,
  StudentProfile,
  UserSavedItem,
} from '@shared/types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface OpportunityContextValue {
  opportunities: Opportunity[];
  savedItems: UserSavedItem[];
  savedIds: Set<string>;
  profile: StudentProfile | null;
  isLoading: boolean;
  error: string | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;
  refreshOpportunities: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  toggleSave: (opportunityId: string) => Promise<boolean>;
  recordView: (opportunityId: string) => Promise<void>;
  updateProfile: (updates: Partial<StudentProfile>) => Promise<StudentProfile | null>;
  createOpportunity: (input: OpportunityCreateInput) => Promise<Opportunity>;
  updateOpportunity: (id: string, input: OpportunityUpdateInput) => Promise<Opportunity>;
  toggleFeatured: (id: string, isFeatured: boolean) => Promise<Opportunity>;
  deleteOpportunity: (id: string) => Promise<void>;
}

const OpportunityContext = createContext<OpportunityContextValue | undefined>(
  undefined
);

export function OpportunityProvider({ children }: { children: React.ReactNode }) {
  const { token, isAuthenticated } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedItems, setSavedItems] = useState<UserSavedItem[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const refreshOpportunities = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listOpportunities();
      setOpportunities(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load opportunities.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!token || !isAuthenticated) {
      setSavedItems([]);
      setProfile(null);
      return;
    }

    try {
      const [saved, userProfile] = await Promise.all([
        api.listSaved(token),
        api.getProfile(token),
      ]);
      setSavedItems(saved);
      setProfile(userProfile);
    } catch {
      // Fail gracefully without blocking public exploration
    }
  }, [token, isAuthenticated]);

  useEffect(() => {
    void refreshOpportunities();
  }, [refreshOpportunities]);

  useEffect(() => {
    void refreshUserData();
  }, [refreshUserData]);

  const savedIds = useMemo(
    () => new Set(savedItems.map((s) => s.opportunityId)),
    [savedItems]
  );

  const toggleSave = useCallback(
    async (opportunityId: string): Promise<boolean> => {
      if (!token || !isAuthenticated) {
        notify('Please sign in to save opportunities.', 'info');
        return false;
      }

      const currentlySaved = savedIds.has(opportunityId);
      try {
        if (currentlySaved) {
          await api.unsaveOpportunity(opportunityId, token);
          setSavedItems((prev) =>
            prev.filter((item) => item.opportunityId !== opportunityId)
          );
          notify('Removed from Saved Opportunities.', 'info');
          return false;
        } else {
          const saved = await api.saveOpportunity(opportunityId, token);
          setSavedItems((prev) => [saved, ...prev]);
          notify('Opportunity bookmarked!', 'success');
          return true;
        }
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Could not update saved state.',
          'error'
        );
        return currentlySaved;
      }
    },
    [token, isAuthenticated, savedIds, notify]
  );

  const recordView = useCallback(
    async (opportunityId: string) => {
      if (!token || !isAuthenticated) return;
      try {
        const updatedProfile = await api.recordView(opportunityId, token);
        setProfile(updatedProfile);
      } catch {
        // Non-critical telemetry
      }
    },
    [token, isAuthenticated]
  );

  const updateProfile = useCallback(
    async (updates: Partial<StudentProfile>) => {
      if (!token) return null;
      const updated = await api.updateProfile(updates, token);
      setProfile(updated);
      notify('Preferences saved.', 'success');
      return updated;
    },
    [token, notify]
  );

  const createOpportunity = useCallback(
    async (input: OpportunityCreateInput) => {
      if (!token) throw new Error('Authentication required');
      const created = await api.createOpportunity(input, token);
      setOpportunities((prev) => [created, ...prev]);
      notify('Opportunity published!', 'success');
      return created;
    },
    [token, notify]
  );

  const updateOpportunity = useCallback(
    async (id: string, input: OpportunityUpdateInput) => {
      if (!token) throw new Error('Authentication required');
      const updated = await api.updateOpportunity(id, input, token);
      setOpportunities((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify('Opportunity updated.', 'success');
      return updated;
    },
    [token, notify]
  );

  const toggleFeatured = useCallback(
    async (id: string, isFeatured: boolean) => {
      if (!token) throw new Error('Authentication required');
      const updated = await api.toggleFeatureOpportunity(id, isFeatured, token);
      setOpportunities((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify(
        isFeatured ? 'Marked as Featured.' : 'Removed from Featured.',
        'success'
      );
      return updated;
    },
    [token, notify]
  );

  const deleteOpportunity = useCallback(
    async (id: string) => {
      if (!token) throw new Error('Authentication required');
      await api.deleteOpportunity(id, token);
      setOpportunities((prev) => prev.filter((o) => o.id !== id));
      setSavedItems((prev) => prev.filter((s) => s.opportunityId !== id));
      notify('Opportunity deleted.', 'info');
    },
    [token, notify]
  );

  return (
    <OpportunityContext.Provider
      value={{
        opportunities,
        savedItems,
        savedIds,
        profile,
        isLoading,
        error,
        toasts,
        dismissToast,
        notify,
        refreshOpportunities,
        refreshUserData,
        toggleSave,
        recordView,
        updateProfile,
        createOpportunity,
        updateOpportunity,
        toggleFeatured,
        deleteOpportunity,
      }}
    >
      {children}
    </OpportunityContext.Provider>
  );
}

export function useOpportunities(): OpportunityContextValue {
  const ctx = useContext(OpportunityContext);
  if (!ctx) {
    throw new Error('useOpportunities must be used within OpportunityProvider');
  }
  return ctx;
}
