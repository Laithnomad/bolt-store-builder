import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Auth } from './pages/Auth';
import { Dashboard } from './pages/Dashboard';
import { StoreSettings } from './pages/StoreSettings';
import { ProductManagement } from './pages/ProductManagement';
import { OrderManagement } from './pages/OrderManagement';
import { SellerDashboard } from './pages/SellerDashboard';
import { Storefront } from './pages/Storefront';
import { Checkout } from './pages/Checkout';
import { OrderConfirmation } from './pages/OrderConfirmation';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/store/:storeId/settings" element={<ProtectedRoute><StoreSettings /></ProtectedRoute>} />
          <Route path="/store/:storeId/products" element={<ProtectedRoute><ProductManagement /></ProtectedRoute>} />
          <Route path="/store/:storeId/orders" element={<ProtectedRoute><OrderManagement /></ProtectedRoute>} />
          <Route path="/store/:storeId/dashboard" element={<ProtectedRoute><SellerDashboard /></ProtectedRoute>} />
          <Route path="/shop/:storeSlug" element={<Storefront />} />
          <Route path="/shop/:storeSlug/checkout" element={<Checkout />} />
          <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
