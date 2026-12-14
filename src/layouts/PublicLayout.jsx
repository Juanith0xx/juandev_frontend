import { Outlet } from 'react-router-dom';
import usePublicMotion from '../hooks/usePublicMotion';
import MobileTabBar from '../components/public/MobileTabBar';
import { ToastProvider } from '../context/ToastContext';
import ToastContainer from '../components/ui/ToastContainer';
import '../styles/public-system.css';
import '../styles/motion-buttons.css';
import '../styles/feedback-system.css';

export default function PublicLayout() {
  usePublicMotion();
  return (
    <div data-public-motion-root className="jd-public theme-page min-h-screen">
      <ToastProvider>
        <Outlet />
        <MobileTabBar />
        <ToastContainer />
      </ToastProvider>
    </div>
  );
}
