import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import CartDrawer from './components/cart/CartDrawer/CartDrawer';
import Home from './pages/Home';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import CustomerOrders from './pages/CustomerOrders';
import Vendor from './pages/Vendor';
import VendorPacks from './pages/VendorPacks';
import VendorPay from './pages/VendorPay';
import AdminRoute from './components/AdminRoute';
import AdminPayments from './pages/AdminPayments';
import Shop from './pages/Shop';
import Terms from './pages/Terms';
import SalesTerms from './pages/SalesTerms';
import Privacy from './pages/Privacy';
import VendorDashboard from './pages/VendorDashboard';
import Checkout from './pages/Checkout';
import Category from './pages/Category';
import Categories from './pages/Categories';
import NewArrivals from './pages/NewArrivals';
import Product from './pages/Product';
import Search from './pages/Search';
import Favorites from './pages/Favorites';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <CartDrawer />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/vendor" element={<Vendor />} />
              <Route path="/vendor/packs" element={<VendorPacks />} />
              <Route path="/vendor/pay" element={<VendorPay />} />
              <Route path="/admin/payments" element={<AdminRoute><AdminPayments /></AdminRoute>} />
              <Route path="/shop/:id" element={<Shop />} />
              <Route path="/cgu" element={<Terms />} />
              <Route path="/cgv" element={<SalesTerms />} />
              <Route path="/confidentialite" element={<Privacy />} />
              <Route path="/vendor/dashboard" element={<VendorDashboard />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/category/:slug" element={<Category />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/nouveautes" element={<NewArrivals />} />
              <Route path="/product/:id" element={<Product />} />
              <Route path="/recherche" element={<Search />} />
              <Route path="/favoris" element={<Favorites />} />
              <Route path="/mes-commandes" element={<CustomerOrders />} />
            </Routes>
          </BrowserRouter>
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  );
}
