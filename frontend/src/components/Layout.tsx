import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AdsenseAd from './AdsenseAd';

const Layout = () => {
  const { token, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-900 text-gray-200">
      <header className="w-full py-4 px-8">
        <div className="flex items-center justify-between">
          <Link to="/">
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
              Bruhlosophy
            </h1>
          </Link>
          {token && (
            <div className="space-x-2">
              <Link to="/crews" className="px-4 py-2 font-bold text-white bg-yellow-600 rounded-md hover:bg-yellow-700">
                Crews
              </Link>
              <Link to="/dashboard" className="px-4 py-2 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700">
                My Dashboard
              </Link>
              <Link to="/homies" className="px-4 py-2 font-bold text-white bg-green-600 rounded-md hover:bg-green-700">
                My Homies
              </Link>
              <button
                onClick={logout}
                className="px-4 py-2 font-bold text-white bg-purple-600 rounded-md hover:bg-purple-700"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="w-full flex-grow flex items-center justify-center p-4">
        <Outlet />
      </main>
      <footer className="w-full py-8 text-center">
        <div className="mb-4">
          <AdsenseAd adSlotId="YYYYYYYYYY" />
        </div>
        <div className="space-x-6">
          <Link to="/about" className="text-gray-400 hover:underline">
            About Us
          </Link>
          <Link to="/contact" className="text-gray-400 hover:underline">
            Contact Us
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
