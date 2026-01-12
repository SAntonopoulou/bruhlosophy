import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const DemoDilemma: React.FC = () => {
  const [step, setStep] = useState(1);
  const [choice, setChoice] = useState('');
  const [money, setMoney] = useState(500000);

  const handleChoice = (chosen: string) => {
    setChoice(chosen);
    setStep(2);
  };

  const handleSeeResults = () => {
    setStep(3);
  };

  return (
    <div className="w-full max-w-2xl p-8 mb-8 space-y-6 bg-gray-800 rounded-lg shadow-md text-center">
      {/* Step 1: The Question */}
      {step >= 1 && (
        <>
          <h2 className="text-2xl font-bold">
            Real talk: you jackin' into a perfect fake world forever, OR you stayin' here with all the real-world mess?
          </h2>
          <div className="space-y-4 pt-4">
            <button
              onClick={() => handleChoice('Plug me in')}
              className={`w-full py-3 text-lg font-semibold rounded-lg transition-all duration-300 ${
                step > 1
                  ? choice === 'Plug me in'
                    ? 'bg-purple-600 text-white'
                    : 'opacity-0 h-0 p-0 border-0'
                  : 'bg-gray-700 hover:bg-purple-500'
              }`}
            >
              Plug me in
            </button>
            <button
              onClick={() => handleChoice('Keep it real')}
              className={`w-full py-3 text-lg font-semibold rounded-lg transition-all duration-300 ${
                step > 1
                  ? choice === 'Keep it real'
                    ? 'bg-purple-600 text-white'
                    : 'opacity-0 h-0 p-0 border-0'
                  : 'bg-gray-700 hover:bg-purple-500'
              }`}
            >
              Keep it real
            </button>
          </div>
        </>
      )}

      {/* Step 2: The Price */}
      {step === 2 && (
        <div className="space-y-6 pt-4">
          <h3 className="text-xl">Aight, what's your price to flip?</h3>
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
            onClick={handleSeeResults}
            className="w-full py-3 font-bold text-white bg-green-600 rounded-md hover:bg-green-700"
          >
            See How You Compare
          </button>
        </div>
      )}

      {/* Step 3: The Hook */}
      {step === 3 && (
        <div className="space-y-8 pt-4">
          <p className="text-xl leading-relaxed">
            The verdict is in... <span className="font-bold">58%</span> of bruhs would rather <span className="font-bold text-purple-400">keep it real</span>. You chose to '<span className="font-bold text-purple-400">{choice}</span>'.
          </p>
          <p className="text-2xl font-bold text-white pt-4">
            See? This is the game. To save your answers, get real-time global stats, and build your own Gigachad Report, you gotta sign up or log in.
          </p>
          <div className="mt-4">
            <p className="text-sm text-gray-400">New here?</p>
            <Link to="/register">
              <button className="w-full py-3 mt-2 font-bold text-white bg-green-600 rounded-md hover:bg-green-700">
                Get in on this
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* Always-on Login Button */}
      <div className="pt-8">
        <p className="text-sm text-gray-400">Already a homie?</p>
        <Link to="/login">
          <button className="w-full py-2 mt-2 font-bold text-white bg-purple-600 rounded-md hover:bg-purple-700">
            Let's Vibe
          </button>
        </Link>
      </div>
    </div>
  );
};

export default DemoDilemma;
