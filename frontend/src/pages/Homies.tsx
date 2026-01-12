import React, { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

interface UserProfile {
  email: string;
  unique_id: string;
}

interface Homie {
  email: string;
  unique_id: string;
}

interface HomieData {
  pending_received: Homie[];
  pending_sent: Homie[];
  confirmed_homies: Homie[];
}

const Homies: React.FC = () => {
  const { token } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [homieData, setHomieData] = useState<HomieData | null>(null);
  const [addHomieId, setAddHomieId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const profileRes = await api.get('/users/me/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(profileRes.data);

      const homiesRes = await api.get('/homies', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHomieData(homiesRes.data);
    } catch (err) {
      setError('Failed to fetch your data');
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddHomie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setMessage('');
    try {
      const response = await api.post('/homies', { unique_id: addHomieId }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage(response.data.message);
      setAddHomieId('');
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send request');
    }
  };

  const handleAcceptRequest = async (requesterId: string) => {
    if (!token) return;
    try {
      const response = await api.post(`/homies/accept/${requesterId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage(response.data.message);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to accept request');
    }
  };
  
  const handleRemoveOrDeny = async (otherUserId: string, isRequest: boolean) => {
    if (!token) return;
    const endpoint = isRequest ? `/homies/request/${otherUserId}` : `/homies/${otherUserId}`;
    try {
      const response = await api.delete(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessage(response.data.message);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to process request');
    }
  };

  return (
    <div className="w-full max-w-4xl p-8 space-y-8 bg-gray-800 rounded-lg shadow-md">
      <h1 className="text-3xl font-bold text-center">Your Homie Network</h1>
      
      {profile && (
        <div className="p-4 bg-gray-900 rounded-lg text-center">
          <p className="text-lg">Your Shareable ID:</p>
          <p className="text-2xl font-mono bg-gray-700 p-2 rounded mt-2 inline-block cursor-pointer" onClick={() => navigator.clipboard.writeText(profile.unique_id)}>
            {profile.unique_id}
          </p>
          <p className="text-sm text-gray-400 mt-1">(Click to copy)</p>
        </div>
      )}

      <form onSubmit={handleAddHomie} className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Add a Homie</h2>
        <div>
          <label className="block text-sm font-medium text-gray-300">Homie's Unique ID</label>
          <input
            type="text"
            value={addHomieId}
            onChange={(e) => setAddHomieId(e.target.value)}
            className="w-full px-3 py-2 mt-1 text-gray-200 bg-gray-700 border border-gray-600 rounded-md"
            required
          />
        </div>
        <button type="submit" className="w-full py-2 font-bold text-white bg-purple-600 rounded-md hover:bg-purple-700">
          Send Homie Request
        </button>
        {error && <p className="text-sm text-red-500 text-center">{error}</p>}
        {message && <p className="text-sm text-green-500 text-center">{message}</p>}
      </form>

      {/* New Homie Requests */}
      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">New Homie Requests</h2>
        <div className="max-h-60 overflow-y-auto space-y-3 p-4 bg-gray-900 rounded-lg">
          {homieData?.pending_received.length > 0 ? (
            homieData.pending_received.map((homie) => (
              <div key={homie.unique_id} className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
                <p className="font-semibold">{homie.email}</p>
                <div className="space-x-2">
                  <button onClick={() => handleAcceptRequest(homie.unique_id)} className="px-3 py-1 font-bold text-white bg-green-600 rounded-md hover:bg-green-700">Accept</button>
                  <button onClick={() => handleRemoveOrDeny(homie.unique_id, true)} className="px-3 py-1 font-bold text-white bg-red-600 rounded-md hover:bg-red-700">Deny</button>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400">No new requests. It's quiet out here.</p>
          )}
        </div>
      </div>

      {/* Your Homies */}
      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Your Homies</h2>
        <div className="max-h-60 overflow-y-auto space-y-3 p-4 bg-gray-900 rounded-lg">
          {homieData?.confirmed_homies.length > 0 ? (
            homieData.confirmed_homies.map((homie) => (
              <div key={homie.unique_id} className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
                <p className="font-semibold">{homie.email}</p>
                <button onClick={() => handleRemoveOrDeny(homie.unique_id, false)} className="px-3 py-1 font-bold text-white bg-red-600 rounded-md hover:bg-red-700">Remove</button>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400">You ain't got no homies yet. Go make some.</p>
          )}
        </div>
      </div>

      {/* Sent Requests */}
      <div className="space-y-4 pt-4">
        <h2 className="text-2xl font-bold">Sent Requests</h2>
        <div className="max-h-60 overflow-y-auto space-y-3 p-4 bg-gray-900 rounded-lg">
          {homieData?.pending_sent.length > 0 ? (
            homieData.pending_sent.map((homie) => (
              <div key={homie.unique_id} className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
                <p className="font-semibold">{homie.email}</p>
                <button onClick={() => handleRemoveOrDeny(homie.unique_id, true)} className="px-3 py-1 font-bold text-white bg-yellow-600 rounded-md hover:bg-yellow-700">Cancel</button>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-400">No pending requests sent.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Homies;
