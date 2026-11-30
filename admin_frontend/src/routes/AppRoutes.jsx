import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from '../pages/Login/Login';
import Layout from '../components/layout/Layout';
import ProtectedRoute from './ProtectedRoute';
import Home from '../pages/Home/Home';
import Spaces from '../pages/Spaces/Spaces';
import Profile from '../pages/Profile/Profile';
import Notifications from '../pages/Notifications/Notifications';
import Guests from '../pages/Guests/Guests';

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="spaces" element={<Spaces />} />
          <Route path="profile" element={<Profile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="guests" element={<Guests />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;