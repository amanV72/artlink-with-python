import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      // User state
      userId: null,         // DB numeric ID (Long) — used for follow endpoints
      keycloakId: null,     // UUID / keycloak string — used as X-User-ID for posts
      username: null,
      fullName: null,
      profilePicture: null,
      bio: null,
      category: null,
      portfolioUrl: null,
      skills: [],
      isLoggedIn: false,
      needsOnboarding: false, // true right after signup until profile is filled

      // Actions
      login: (user, isNew = false) => set({
        userId: user.id?.toString() ?? null,
        keycloakId: user.keycloakId ?? user.id?.toString(),
        username: user.username,
        fullName: user.fullName,
        profilePicture: user.profilePicture ?? null,
        bio: user.bio ?? null,
        category: user.category ?? null,
        portfolioUrl: user.portfolioUrl ?? null,
        skills: user.skills ?? [],
        isLoggedIn: true,
        needsOnboarding: isNew, // true only on fresh signup
      }),

      completeOnboarding: () => set({ needsOnboarding: false }),

      updateProfile: (updates) => set((state) => ({ ...state, ...updates })),

      logout: () => set({
        userId: null,
        keycloakId: null,
        username: null,
        fullName: null,
        profilePicture: null,
        bio: null,
        category: null,
        portfolioUrl: null,
        skills: [],
        isLoggedIn: false,
        needsOnboarding: false,
      }),
    }),
    {
      name: 'artlink-auth',
      partialize: (state) => ({
        userId: state.userId,
        keycloakId: state.keycloakId,
        username: state.username,
        fullName: state.fullName,
        profilePicture: state.profilePicture,
        bio: state.bio,
        category: state.category,
        portfolioUrl: state.portfolioUrl,
        skills: state.skills,
        isLoggedIn: state.isLoggedIn,
        needsOnboarding: state.needsOnboarding,
      }),
    }
  )
);

export default useAuthStore;
