import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import ConfirmationModal from '../components/ConfirmationModal';

interface CrewMember {
  email: string;
  unique_id: string;
  id: number;
}

interface CrewDetail {
  id: number;
  name: string;
  owner_id: number;
  members: CrewMember[];
}

interface CrewStats {
  average_switch_price: number;
}

interface Homie {
  email: string;
  unique_id: string;
}

const CrewDetail: React.FC = () => {
  const { crewId } = useParams<{ crewId: string }>();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [crew, setCrew] = useState<CrewDetail | null>(null);
  const [stats, setStats] = useState<CrewStats | null>(null);
  const [homies, setHomies] = useState<Homie[]>([]);
  const [selectedHomie, setSelectedHomie] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [isLeaveModalOpen, setLeaveModalOpen] = useState(false);
  const [isRemoveModalOpen, setRemoveModalOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [crewRes, statsRes, homiesRes] = await Promise.all([
        api.get(`/crews/${crewId}`, { headers: { Authorization: `Bearer ${token}` } }),
        api.get(`/crews/${crewId}/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        api.get('/homies', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setCrew(crewRes.data);
      setStats(statsRes.data);
      setHomies(homiesRes.data.confirmed_homies);
    } catch (error) {
      setError("Failed to fetch crew details");
    }
  }, [token, crewId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInviteStatus(null);
    if (!selectedHomie) return;
    try {
      await api.post(`/crews/${crewId}/invite`, { homie_unique_id: selectedHomie }, { headers: { Authorization: `Bearer ${token}` } });
      setInviteStatus("Invite sent!");
      setSelectedHomie('');
      setTimeout(() => setInviteStatus(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to send invite");
    }
  };

  const handleLeaveCrew = async () => {
    setLeaveModalOpen(true);
  };

  const confirmLeaveCrew = async () => {
    try {
      await api.delete(`/crews/${crewId}/leave`, { headers: { Authorization: `Bearer ${token}` } });
      navigate('/crews');
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to leave crew");
    } finally {
      setLeaveModalOpen(false);
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    setMemberToRemove(memberId);
    setRemoveModalOpen(true);
  };

  const confirmRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      await api.delete(`/crews/${crewId}/members/${memberToRemove}`, { headers: { Authorization: `Bearer ${token}` } });
      // Refetch data to update the member list
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to remove member");
    } finally {
      setRemoveModalOpen(false);
      setMemberToRemove(null);
    }
  };

  if (error) return <div className="text-center text-red-500">{error}</div>;
  if (!crew) return <div className="text-center">Loading crew...</div>;

  const isOwner = user?.id === crew.owner_id;
  const memberUniqueIds = new Set(crew.members.map(m => m.unique_id));
  const invitableHomies = homies.filter(h => !memberUniqueIds.has(h.unique_id));

  return (
    <div className="w-full max-w-4xl p-8 space-y-6 bg-gray-800 rounded-lg shadow-md">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">{crew.name}</h1>
        {!isOwner && (
          <button onClick={handleLeaveCrew} className="px-4 py-2 font-bold text-white bg-red-600 rounded-md hover:bg-red-700">
            Leave Crew
          </button>
        )}
      </div>
      
      {stats && (
        <div className="text-center text-2xl">
          Crew Average Switch Price: <span className="font-mono">${stats.average_switch_price.toLocaleString()}</span>
        </div>
      )}

      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Members</h2>
        <div className="p-4 bg-gray-900 rounded-lg space-y-2">
          {crew.members.map((member) => (
            <div key={member.unique_id} className="flex justify-between items-center p-2 bg-gray-700 rounded">
              <span>{member.email} {member.id === crew.owner_id && '(Owner)'}</span>
              {isOwner && member.id !== user?.id && (
                <button onClick={() => handleRemoveMember(member.id)} className="px-3 py-1 text-sm font-bold text-white bg-red-600 rounded-md hover:bg-red-700">
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {isOwner && (
        <form onSubmit={handleInvite} className="space-y-4 pt-4">
          <h2 className="text-2xl font-bold">Invite a Homie</h2>
          {inviteStatus && <p className="text-green-500 text-center">{inviteStatus}</p>}
          <select value={selectedHomie} onChange={(e) => setSelectedHomie(e.target.value)} className="w-full p-2 bg-gray-700 rounded">
            <option value="">Select a homie to invite</option>
            {invitableHomies.map(homie => (
              <option key={homie.unique_id} value={homie.unique_id}>{homie.email}</option>
            ))}
          </select>
          <button type="submit" className="w-full py-2 font-bold text-white bg-purple-600 rounded-md">Send Invite</button>
        </form>
      )}

      <ConfirmationModal
        isOpen={isLeaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        onConfirm={confirmLeaveCrew}
        title="Leave Crew?"
        message="Are you sure you want to leave this crew? This can't be undone, bruh."
      />
      <ConfirmationModal
        isOpen={isRemoveModalOpen}
        onClose={() => setRemoveModalOpen(false)}
        onConfirm={confirmRemoveMember}
        title="Remove Homie?"
        message="Are you sure you want to remove this homie from the crew? They'll have to be invited back."
      />
    </div>
  );
};

export default CrewDetail;
