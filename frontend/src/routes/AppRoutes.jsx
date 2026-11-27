import { Route, Routes } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { STATIC_PAGES } from '../config/navigation';
import Home from '../pages/Home';
import InfoPage from '../pages/InfoPage';
import ProductListing from '../pages/ProductListing';
import ProductDetails from '../pages/ProductDetails';
import CartPage from '../pages/CartPage';
import WishlistPage from '../pages/WishlistPage';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Checkout from '../pages/Checkout';
import Profile from '../pages/account/Profile';
import Orders from '../pages/account/Orders';
import OrderDetails from '../pages/account/OrderDetails';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import AdminLayout from '../pages/admin/AdminLayout';
import Dashboard from '../pages/admin/Dashboard';
import AdminProducts from '../pages/admin/Products';
import AdminCategories from '../pages/admin/Categories';
import AdminOrders from '../pages/admin/Orders';
import AdminCustomers from '../pages/admin/Customers';
import AdminReviews from '../pages/admin/Reviews';
import NotFound from '../pages/NotFound';

/** Route table: storefront, signed-in customer pages and the admin area. */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        {/* product listing, search, filters and sorting */}
        <Route path="shop/:section" element={<ProductListing />} />
        <Route path="shop/:section/:category" element={<ProductListing />} />
        <Route path="products" element={<ProductListing />} />

        {/* product details, cart and wishlist */}
        <Route path="product/:slug" element={<ProductDetails />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="wishlist" element={<WishlistPage />} />

        {/* Signed-in customer pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="account" element={<Profile />} />
          <Route path="account/orders" element={<Orders />} />
          <Route path="account/orders/:id" element={<OrderDetails />} />
        </Route>

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Footer information pages */}
        {STATIC_PAGES.map((page) => (
          <Route key={page.path} path={page.path.slice(1)} element={<InfoPage path={page.path} />} />
        ))}

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin area: own layout, admin-only. The API enforces this independently (401/403). */}
      <Route element={<AdminRoute />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reviews" element={<AdminReviews />} />
        </Route>
      </Route>
    </Routes>
  );
}
