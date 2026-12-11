import { Navigate, Route, Routes } from 'react-router-dom';

import { MainLayout } from './layouts/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MetricsPage } from './pages/MetricsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ObservabilityPage } from './pages/ObservabilityPage';
import { AfterSalePage } from './pages/order/AfterSalePage';
import { OrderDetailPage } from './pages/order/OrderDetailPage';
import { OrderListPage } from './pages/order/OrderListPage';
import { AdvicePage } from './pages/assessment/AdvicePage';
import { LabelMappingPage } from './pages/assessment/LabelMappingPage';
import { ReportsPage } from './pages/assessment/ReportsPage';
import { ScalePage } from './pages/assessment/ScalePage';
import { CatalogPage } from './pages/product/CatalogPage';
import { ProductEditPage } from './pages/product/ProductEditPage';
import { ProductListPage } from './pages/product/ProductListPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<MainLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductListPage />} />
        <Route path="products/catalog" element={<CatalogPage />} />
        <Route path="products/new" element={<ProductEditPage />} />
        <Route path="products/:id" element={<ProductEditPage />} />
        <Route path="orders" element={<OrderListPage />} />
        <Route path="orders/after-sales" element={<AfterSalePage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="content" element={<NotFoundPage />} />
        <Route path="assessment" element={<Navigate to="/assessment/scale" replace />} />
        <Route path="assessment/scale" element={<ScalePage />} />
        <Route path="assessment/labels" element={<LabelMappingPage />} />
        <Route path="assessment/advice" element={<AdvicePage />} />
        <Route path="assessment/reports" element={<ReportsPage />} />
        <Route path="metrics" element={<MetricsPage />} />
        <Route path="observability" element={<ObservabilityPage />} />
        <Route path="system" element={<NotFoundPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
