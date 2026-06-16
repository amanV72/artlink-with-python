/**
 * SearchProfile — intermediary page that resolves a Keycloak UUID
 * (returned by search service) to the numeric DB id, then redirects
 * to /profile/{numericId}.
 */
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getUserByKeycloakId } from '../api/users';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function SearchProfile() {
  const { keycloakId } = useParams();
  const navigate = useNavigate();

  const { data: user, isError } = useQuery({
    queryKey: ['userByKC', keycloakId],
    queryFn: () => getUserByKeycloakId(keycloakId),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    enabled: !!keycloakId,
  });

  useEffect(() => {
    if (user?.id) {
      navigate(`/profile/${user.id}`, { replace: true });
    }
  }, [user, navigate]);

  if (isError) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="emoji">👤</div>
          <h3>User not found</h3>
          <p>This profile could not be resolved.</p>
        </div>
      </div>
    );
  }

  return <LoadingSpinner center />;
}
