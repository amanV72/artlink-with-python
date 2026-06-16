import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { followUser, unfollowUser, getFollowStatus } from '../../api/users';
import useAuthStore from '../../store/authStore';
import { motion } from 'framer-motion';
import './FollowButton.css';

export default function FollowButton({ targetUserId, onToggle }) {
  const { userId } = useAuthStore();
  const qc = useQueryClient();

  // ── All hooks must come before any conditional returns ───────────────────
  const isOwnProfile = !!(userId && userId === targetUserId?.toString());
  const canQuery = !!targetUserId && !!userId && !isOwnProfile;

  const { data: statusData, isLoading: statusLoading } = useQuery({
    queryKey: ['followStatus', targetUserId],
    queryFn: () => getFollowStatus(targetUserId),
    enabled: canQuery,
    staleTime: 1000 * 30,
    retry: false,
  });

  const [following, setFollowing] = useState(false);

  useEffect(() => {
    if (statusData?.following !== undefined) {
      setFollowing(statusData.following);
    }
  }, [statusData]);

  // Pass current following state AS ARGUMENT to avoid stale closure
  const mutation = useMutation({
    mutationFn: ({ isCurrentlyFollowing }) =>
      isCurrentlyFollowing ? unfollowUser(targetUserId) : followUser(targetUserId),

    onMutate: ({ isCurrentlyFollowing }) => {
      setFollowing(!isCurrentlyFollowing);
    },

    onSuccess: (data, { isCurrentlyFollowing }) => {
      // Use server response if available, otherwise use toggled state
      if (data?.following !== undefined) {
        setFollowing(data.following);
      } else {
        setFollowing(!isCurrentlyFollowing);
      }
      qc.invalidateQueries({ queryKey: ['user', targetUserId] });
      qc.invalidateQueries({ queryKey: ['followStatus', targetUserId] });
      if (onToggle) onToggle(!isCurrentlyFollowing);
    },

    onError: (_err, { isCurrentlyFollowing }) => {
      // Revert optimistic update and re-sync from backend
      setFollowing(isCurrentlyFollowing);
      qc.invalidateQueries({ queryKey: ['followStatus', targetUserId] });
    },
  });

  // ── Conditional renders AFTER all hooks ──────────────────────────────────
  if (isOwnProfile || !targetUserId || !userId) return null;

  if (statusLoading) {
    return <button className="follow-btn follow-btn--follow" disabled>…</button>;
  }

  return (
    <motion.button
      className={`follow-btn ${following ? 'follow-btn--following' : 'follow-btn--follow'}`}
      onClick={() => mutation.mutate({ isCurrentlyFollowing: following })}
      disabled={mutation.isPending}
      whileTap={{ scale: 0.95 }}
      id={`follow-btn-${targetUserId}`}
      aria-label={following ? 'Unfollow' : 'Follow'}
    >
      {mutation.isPending ? (
        <span className="follow-btn-spinner" />
      ) : following ? (
        <><span className="follow-btn-check">✓</span> Following</>
      ) : (
        <>+ Follow</>
      )}
    </motion.button>
  );
}
