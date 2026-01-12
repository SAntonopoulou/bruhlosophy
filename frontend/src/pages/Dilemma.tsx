import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

interface Choice {
  id: number;
  text: string;
}

interface Question {
  id: number;
  text: string;
  choices: Choice[];
}

const Dilemma: React.FC = () => {
  const { token } = useAuth();
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null);
  const [money, setMoney] = useState(500000);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDilemma = async () => {
      try {
        const response = await api.get('/dilemma/next', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setQuestion(response.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to fetch dilemma');
      }
    };
    fetchDilemma();
  }, [token]);

  const handleChoiceClick = (choice: Choice) => {
    setSelectedChoice(choice);
  };

  const handleSubmit = async () => {
    if (!question || !selectedChoice) return;
    try {
      await api.post(
        '/dilemma/answer',
        {
          question_id: question.id,
          chosen_choice_id: selectedChoice.id,
          money_to_switch: money,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/stats/${question.id}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit answer');
    }
  };

  if (error) {
    return <div className="text-center text-red-500">{error}</div>;
  }

  if (!question) {
    return <div className="text-center">Cookin' up a deep one...</div>;
  }

  return (
    <div className="w-full max-w-2xl p-8 space-y-8 text-center bg-gray-800 rounded-lg shadow-md">
      <h1 className="text-3xl font-bold">{question.text}</h1>
      <div className="space-y-4">
        {question.choices.map((choice) => (
          <button
            key={choice.id}
            onClick={() => handleChoiceClick(choice)}
            className={`w-full py-4 text-lg font-semibold rounded-lg transition-all ${
              selectedChoice
                ? selectedChoice.id === choice.id
                  ? 'bg-purple-600 text-white'
                  : 'hidden'
                : 'bg-gray-700 hover:bg-purple-500'
            }`}
          >
            {choice.text}
          </button>
        ))}
      </div>
      {selectedChoice && (
        <div className="space-y-6 pt-4">
          <h2 className="text-xl">Aight, what's your price to flip?</h2>
          <input
            type="range"
            min="0"
            max="1000000"
            step="1000"
            value={money}
            onChange={(e) => setMoney(parseInt(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
          <p className="text-2xl font-mono">${money.toLocaleString()}</p>
          <button
            onClick={handleSubmit}
            className="w-full py-3 font-bold text-white bg-green-600 rounded-md hover:bg-green-700"
          >
            Lock It In
          </button>
          <Link to="/dashboard" className="inline-block mt-4 text-purple-400 hover:underline">
            View My Dashboard
          </Link>
        </div>
      )}
    </div>
  );
};

export default Dilemma;
