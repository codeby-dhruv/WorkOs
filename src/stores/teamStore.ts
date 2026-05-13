import { create } from 'zustand';
import { subscribeUsers } from '../services/taskService';
import type { UserProfile } from '../types';

interface TeamState {
  users: UserProfile[];
  usersReady: boolean;
  usersSubscriptionStarted: boolean;
  startUsersSubscription: () => void;
}

let unsubscribeUsers: (() => void) | undefined;

export const useTeamStore = create<TeamState>((set, get) => ({
  users: [],
  usersReady: false,
  usersSubscriptionStarted: false,
  startUsersSubscription: () => {
    if (get().usersSubscriptionStarted) return;

    set({ usersSubscriptionStarted: true });
    unsubscribeUsers = subscribeUsers((users) => {
      set({ users, usersReady: true });
    });
  }
}));

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    unsubscribeUsers?.();
    unsubscribeUsers = undefined;
  });
}
