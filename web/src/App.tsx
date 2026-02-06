import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Session from './pages/Session';
import Settings from './pages/Settings';
import { CyberGridBackground } from './components/CyberGridBackground';

export default function App() {
  return (
    <BrowserRouter>
      <CyberGridBackground>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/session" element={<Session />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </CyberGridBackground>
    </BrowserRouter>
  );
}
