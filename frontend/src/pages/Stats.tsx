import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import AdsenseAd from '../components/AdsenseAd';

interface StatData {
  question_text: string;
  stats: {
    [key: string]: {
      text: string;
      percentage: number;
    };
  };
  average_money_to_switch: number;
  user_answer: {
    chosen_choice_id: number;
    money_to_switch: number;
  };
}

const Stats: React.FC = () => {
  const { questionId } = useParams<{ questionId: string }>();
  const { token } = useAuth();
  const [stats, setStats] = useState<StatData | null>(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get(`/dilemma/stats/${questionId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(response.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to fetch stats');
      }
    };
    fetchStats();
  }, [questionId, token]);

  if (error) {
    return <div className="text-center text-red-500">{error}</div>;
  }

  if (!stats) {
    return <div className="text-center">Crunchin' the numbers...</div>;
  }

  const userChoiceText = stats.stats[stats.user_answer.chosen_choice_id].text;
  const normieChoiceId = Object.keys(stats.stats).reduce((a, b) =>
    stats.stats[a].percentage > stats.stats[b].percentage ? a : b
  );
  const normieChoiceText = stats.stats[normieChoiceId].text;

  return (
    <div className="w-full max-w-2xl p-8 space-y-6 bg-gray-800 rounded-lg shadow-md">
      <h1 className="text-2xl font-bold text-center">{stats.question_text}</h1>
      <div className="space-y-4">
        {Object.values(stats.stats).map((choiceStat, index) => (
          <div key={index}>
            <div className="flex justify-between mb-1">
              <span className="text-base font-medium text-gray-300">{choiceStat.text}</span>
              <span className="text-sm font-medium text-gray-300">{choiceStat.percentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5">
              <div
                className="bg-purple-600 h-2.5 rounded-full"
                style={{ width: `${choiceStat.percentage}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
      <div className="text-center space-y-4 pt-4">
        <p>You chose: <span className="font-bold text-purple-400">{userChoiceText}</span></p>
        <p>What the normies picked: <span className="font-bold">{normieChoiceText}</span></p>
        <p>The world's price tag: <span className="font-mono">${stats.average_money_to_switch.toLocaleString()}</span></p>
        <p>You would switch for: <span className="font-mono">${stats.user_answer.money_to_switch.toLocaleString()}</span></p>
      </div>
      <div className="my-8">
        <AdsenseAd adSlotId="YYYYYYYYYY" />
      </div>
      <div className="flex space-x-4">
        <button
          onClick={() => navigate('/dilemma')}
          className="w-full py-3 mt-4 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700"
        >
          Gimme Another
        </button>
        <Link to="/dashboard" className="w-full">
          <button className="w-full py-3 mt-4 font-bold text-white bg-purple-600 rounded-md hover:bg-purple-700">
            My Dashboard
          </button>
        </Link>
      </div>
    </div>
  );
};

export default Stats;
