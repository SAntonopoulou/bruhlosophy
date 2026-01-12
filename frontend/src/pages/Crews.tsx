import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

interface Crew {
  id: number;
  name: string;
}

interface CrewInvite {
  id: number;
  crew_id: number;
  crew_name: string;
  inviter_name: string;
}

const Crews: React.FC = () => {
  const { token } = useAuth();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [invites, setInvites] = useState<CrewInvite[]>([]);
  const [userTier, setUserTier] = useState('free');
  const [crewName, setCrewName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    if (!token) return;
    setError(null); // Reset error on each fetch

    // Fetch dashboard data first to check subscription status
    try {
      const dashboardRes = await api.get('/users/me/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      setUserTier(dashboardRes.data.subscription_tier);
    } catch (err) {
      setError("Failed to verify your subscription status.");
    }

    // Fetch crews
    try {
      const crewsRes = await api.get('/crews', { headers: { Authorization: `Bearer ${token}` } });
      setCrews(crewsRes.data);
    } catch (err) {
      setError(prev => prev ? `${prev} | Failed to fetch crews.` : "Failed to fetch crews.");
    }

    // Fetch invites
    try {
      const invitesRes = await api.get('/crews/invites', { headers: { Authorization: `Bearer ${token}` } });
      setInvites(invitesRes.data);
    } catch (err) {
      setError(prev => prev ? `${prev} | Failed to fetch invites.` : "Failed to fetch invites.");
    }
  }, [token]);

  useEffect(() => {
    fetchData();
    window.addEventListener('focus', fetchData);
    return () => {
      window.removeEventListener('focus', fetchData);
    };
  }, [fetchData]);

  const handleCreateClick = () => {
    if (userTier === 'free') {
      navigate('/pricing');
    } else {
      setShowCreate(true);
    }
  };

  const handleCreateCrew = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/crews', { name: crewName }, { headers: { Authorization: `Bearer ${token}` } });
      setCrewName('');
      setShowCreate(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create crew");
    }
  };

  const handleAcceptInvite = async (inviteId: number) => {
    setError(null);
    try {
      await api.post(`/crews/invites/accept/${inviteId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to accept invite");
    }
  };

  return (
    <div className="w-full max-w-4xl p-8 space-y-8 bg-gray-800 rounded-lg shadow-md">
      <h1 className="text-3xl font-bold text-center">Your Crews</h1>
      
      {error && <p className="text-red-500 text-center">{error}</p>}

      <div className="text-center">
        <button onClick={handleCreateClick} className="px-6 py-3 font-bold text-white bg-green-600 rounded-md hover:bg-green-700">
          Create New Crew
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateCrew} className="space-y-4 p-4 bg-gray-900 rounded-lg">
          <input type="text" value={crewName} onChange={(e) => setCrewName(e.target.value)} placeholder="Enter crew name" className="w-full p-2 bg-gray-700 rounded" />
          <button type="submit" className="w-full py-2 font-bold text-white bg-purple-600 rounded-md">Confirm</button>
        </form>
      )}

      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Pending Invites</h2>
        {invites.length > 0 ? invites.map(invite => (
          <div key={invite.id} className="flex justify-between items-center p-4 bg-gray-700 rounded-lg">
            <p>{invite.inviter_name} invited you to join '{invite.crew_name}'</p>
            <button onClick={() => handleAcceptInvite(invite.id)} className="px-3 py-1 bg-green-500 rounded">Accept</button>
          </div>
        )) : <p className="text-center text-gray-400">No new invites.</p>}
      </div>

      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Your Crews</h2>
        {crews.length > 0 ? crews.map(crew => (
          <Link key={crew.id} to={`/crews/${crew.id}`}>
            <div className="p-4 bg-gray-700 rounded-lg hover:bg-gray-600">
              <p className="font-bold">{crew.name}</p>
            </div>
          </Link>
        )) : <p className="text-center text-gray-400">You're not in any crews yet.</p>}
      </div>
    </div>
  );
};

export default Crews;
