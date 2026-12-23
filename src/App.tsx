import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { StoreProvider } from './lib/store'

import SiteLayout from './components/SiteLayout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Wishlist from './pages/Wishlist'
import TrackOrder from './pages/TrackOrder'
import About from './pages/About'
import Contact from './pages/Contact'
import FAQ from './pages/FAQ'
import Login from './pages/Login'
import Register from './pages/Register'

import AccountLayout from './pages/account/AccountLayout'
import AccountDashboard from './pages/account/AccountDashboard'
import Profile from './pages/account/Profile'
import Addresses from './pages/account/Addresses'
import Orders from './pages/account/Orders'
import OrderDetail from './pages/account/OrderDetail'
import AccountWishlist from './pages/account/AccountWishlist'
import AccountReviews from './pages/account/AccountReviews'
import Password from './pages/account/Password'

import AdminLayout from './pages/admin/AdminLayout'
import AdminOverview from './pages/admin/AdminOverview'
import AdminProducts from './pages/admin/AdminProducts'
import AdminCategories from './pages/admin/AdminCategories'
import AdminVariations from './pages/admin/AdminVariations'
import AdminInventory from './pages/admin/AdminInventory'
import AdminOrders from './pages/admin/AdminOrders'
import AdminCustomers from './pages/admin/AdminCustomers'
import AdminCoupons from './pages/admin/AdminCoupons'
import AdminBanners from './pages/admin/AdminBanners'
import AdminReviews from './pages/admin/AdminReviews'
import AdminNewsletter from './pages/admin/AdminNewsletter'
import AdminShipping from './pages/admin/AdminShipping'
import AdminPayments from './pages/admin/AdminPayments'
import AdminSettings from './pages/admin/AdminSettings'
import AdminUsers from './pages/admin/AdminUsers'
import AdminLogs from './pages/admin/AdminLogs'

const router = createBrowserRouter([
  {
    path: '/',
    element: <SiteLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', element: <Shop /> },
      { path: 'shop/:category', element: <Shop /> },
      { path: 'product/:slug', element: <ProductDetail /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: <Checkout /> },
      { path: 'wishlist', element: <Wishlist /> },
      { path: 'track-order', element: <TrackOrder /> },
      { path: 'about', element: <About /> },
      { path: 'contact', element: <Contact /> },
      { path: 'faq', element: <FAQ /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      {
        path: 'account',
        element: <AccountLayout />,
        children: [
          { index: true, element: <AccountDashboard /> },
          { path: 'profile', element: <Profile /> },
          { path: 'addresses', element: <Addresses /> },
          { path: 'orders', element: <Orders /> },
          { path: 'orders/:id', element: <OrderDetail /> },
          { path: 'wishlist', element: <AccountWishlist /> },
          { path: 'reviews', element: <AccountReviews /> },
          { path: 'password', element: <Password /> },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminOverview /> },
      { path: 'products', element: <AdminProducts /> },
      { path: 'categories', element: <AdminCategories /> },
      { path: 'variations', element: <AdminVariations /> },
      { path: 'inventory', element: <AdminInventory /> },
      { path: 'orders', element: <AdminOrders /> },
      { path: 'customers', element: <AdminCustomers /> },
      { path: 'coupons', element: <AdminCoupons /> },
      { path: 'banners', element: <AdminBanners /> },
      { path: 'reviews', element: <AdminReviews /> },
      { path: 'newsletter', element: <AdminNewsletter /> },
      { path: 'shipping', element: <AdminShipping /> },
      { path: 'payments', element: <AdminPayments /> },
      { path: 'settings', element: <AdminSettings /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'logs', element: <AdminLogs /> },
    ],
  },
])

export default function App() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
    </StoreProvider>
  )
}
