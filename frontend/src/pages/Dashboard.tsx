import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import AdsenseAd from '../components/AdsenseAd';

interface AnswerHistory {
  question_text: string;
  chosen_choice_text: string;
  money_to_switch: number;
}

interface DashboardData {
  email: string;
  average_switch_price: number;
  answers: AnswerHistory[];
  subscription_tier: string;
}

const Dashboard: React.FC = () => {
  const { token } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(!!searchParams.get('session_id'));

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.get('/users/me/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(response.data);
      return response.data;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to fetch dashboard data');
    }
  }, [token]);

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 5000);
      // Poll for updated data
      const interval = setInterval(async () => {
        const updatedData = await fetchDashboard();
        if (updatedData && updatedData.subscription_tier !== 'free') {
          clearInterval(interval);
        }
      }, 2000);
      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    } else {
      fetchDashboard();
    }
  }, [token, showSuccess, fetchDashboard]);

  const handleManageSubscription = async () => {
    if (!token) return;
    try {
      const response = await api.post('/create-customer-portal-session', {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      window.location.href = response.data.url;
    } catch (err) {
      setError('Failed to open subscription management.');
    }
  };

  const getGigachadLevel = (avgPrice: number) => {
    if (avgPrice === 0) return 'Unshakeable Gigachad';
    if (avgPrice < 50000) return 'A Principled Chad';
    if (avgPrice < 500000) return 'A Normie with a Price';
    return 'A Super-Normie';
  };

  if (error) {
    return <div className="text-center text-red-500">{error}</div>;
  }

  if (!data) {
    return <div className="text-center">Crunchin' the numbers...</div>;
  }

  return (
    <div className="w-full max-w-4xl p-8 space-y-6 bg-gray-800 rounded-lg shadow-md">
      {showSuccess && (
        <div className="p-4 mb-6 bg-green-600 text-white rounded-lg text-center font-bold">
          Aight, you're in! Welcome to the club, my dogg.
        </div>
      )}

      <div className="flex justify-between items-start">
        <h1 className="text-3xl font-bold">Your Gigachad Report</h1>
        <button onClick={handleManageSubscription} className="px-4 py-2 font-bold text-white bg-gray-600 rounded-md hover:bg-gray-700">
          Manage Subscription
        </button>
      </div>

      {data.subscription_tier === 'free' && (
        <div className="p-4 my-6 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg text-center">
          <h2 className="text-2xl font-bold">Wanna Lead Your Own Crew?</h2>
          <p className="text-lg">Stop being a normie. Go Pro to create crews and invite your homies.</p>
          <Link to="/pricing">
            <button className="mt-4 px-6 py-2 font-bold bg-white text-purple-700 rounded-md hover:bg-gray-200">
              Go Pro!
            </button>
          </Link>
        </div>
      )}

      <div className="text-center space-y-2">
        <p className="text-xl">
          Your Vibe: <span className="font-bold text-purple-400">{getGigachadLevel(data.average_switch_price)}</span>
        </p>
        <p className="text-lg">
          Your Average Price Tag: <span className="font-mono">${data.average_switch_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </p>
      </div>
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Your Track Record</h2>
        <div className="max-h-96 overflow-y-auto space-y-4 p-4 bg-gray-900 rounded-lg">
          {data.answers.map((answer, index) => (
            <div key={index} className="p-4 bg-gray-700 rounded-lg">
              <p className="font-semibold">{answer.question_text}</p>
              <p>You chose: <span className="font-bold text-purple-400">{answer.chosen_choice_text}</span></p>
              <p>Your price: <span className="font-mono">${answer.money_to_switch.toLocaleString()}</span></p>
            </div>
          ))}
        </div>
      </div>
      <Link to="/dilemma">
        <button className="w-full py-3 mt-4 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700">
          Keep Cookin'
        </button>
      </Link>
      <div className="mt-8">
        <AdsenseAd adSlotId="YYYYYYYYYY" />
      </div>
    </div>
  );
};

export default Dashboard;
