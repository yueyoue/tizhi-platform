import { Route, Routes } from 'react-router-dom';

import { MainLayout } from './layouts/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<MainLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<NotFoundPage />} />
        <Route path="orders" element={<NotFoundPage />} />
        <Route path="content" element={<NotFoundPage />} />
        <Route path="assessment" element={<NotFoundPage />} />
        <Route path="system" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
