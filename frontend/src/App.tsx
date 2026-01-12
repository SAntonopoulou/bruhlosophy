import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Dilemma from './pages/Dilemma';
import Stats from './pages/Stats';
import About from './pages/About';
import Contact from './pages/Contact';
import Homies from './pages/Homies';
import Pricing from './pages/Pricing';
import Crews from './pages/Crews';
import CrewDetail from './pages/CrewDetail';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { useAuth } from './hooks/useAuth';

function App() {
  const { token } = useAuth();

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dilemma" element={<Dilemma />} />
          <Route path="/stats/:questionId" element={<Stats />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/homies" element={<Homies />} />
          <Route path="/crews" element={<Crews />} />
          <Route path="/crews/:crewId" element={<CrewDetail />} />
        </Route>
        <Route path="/" element={token ? <Navigate to="/dashboard" /> : <Home />} />
      </Route>
    </Routes>
  );
}

export default App;
