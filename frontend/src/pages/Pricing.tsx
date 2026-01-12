import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

const Pricing: React.FC = () => {
  const { token } = useAuth();
  const [error, setError] = useState('');
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');

  const handleUpgrade = async (tier: string) => {
    if (!token) {
      setError("You must be logged in to upgrade.");
      return;
    }
    setLoadingTier(tier);
    setError('');
    try {
      const response = await api.post('/create-checkout-session', { tier }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      window.location.href = response.data.url;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to start upgrade process.');
      setLoadingTier(null);
    }
  };

  return (
    <div className="w-full max-w-4xl p-8 space-y-8 bg-gray-800 rounded-lg shadow-md text-center">
      <h1 className="text-4xl font-bold">Choose Your Vibe</h1>
      <p className="text-lg text-gray-400">Level up your Bruhlosophy game. More crews, more power.</p>
      
      {error && <p className="text-red-500 py-2">{error}</p>}
      {status === 'cancelled' && (
        <p className="text-yellow-400 py-2">All good, the normie life ain't so bad. You can always upgrade later.</p>
      )}

      <div className="grid md:grid-cols-3 gap-8 pt-8">
        {/* Free Tier */}
        <div className="p-6 bg-gray-900 rounded-lg border border-gray-700">
          <h2 className="text-2xl font-bold">Free</h2>
          <p className="text-4xl font-extrabold my-4">$0</p>
          <ul className="space-y-2 text-gray-400">
            <li>Answer unlimited dilemmas</li>
            <li>See global stats</li>
            <li>Build your personal report</li>
            <li>Join unlimited crews</li>
          </ul>
        </div>
        {/* Pro Tier */}
        <div className="p-6 bg-gray-900 rounded-lg border-2 border-purple-500">
          <h2 className="text-2xl font-bold text-purple-400">Pro</h2>
          <p className="text-4xl font-extrabold my-4">$5<span className="text-base font-medium text-gray-400">/mo</span></p>
          <ul className="space-y-2 text-gray-400">
            <li>All Free features, plus:</li>
            <li className="font-bold text-white">Create 1 Crew</li>
            <li>Invite your homies</li>
            <li>See crew-wide stats</li>
          </ul>
          <button onClick={() => handleUpgrade('pro')} disabled={!!loadingTier} className="w-full py-3 mt-6 font-bold text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:bg-gray-500">
            {loadingTier === 'pro' ? 'Cooking...' : 'Go Pro'}
          </button>
        </div>
        {/* Gigachad Tier */}
        <div className="p-6 bg-gray-900 rounded-lg border border-gray-700">
          <h2 className="text-2xl font-bold">Gigachad</h2>
          <p className="text-4xl font-extrabold my-4">$10<span className="text-base font-medium text-gray-400">/mo</span></p>
          <ul className="space-y-2 text-gray-400">
            <li>All Pro features, plus:</li>
            <li className="font-bold text-white">Create up to 5 Crews</li>
            <li>Flex on the normies</li>
            <li>Maximum clout</li>
          </ul>
          <button onClick={() => handleUpgrade('gigachad')} disabled={!!loadingTier} className="w-full py-3 mt-6 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-500">
            {loadingTier === 'gigachad' ? 'Cooking...' : 'Become a Gigachad'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
