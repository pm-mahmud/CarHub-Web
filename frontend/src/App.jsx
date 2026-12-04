import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/layout/SiteLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Cars from "./pages/Cars";
import CarDetails from "./pages/CarDetails";
import SellCar from "./pages/SellCar";
import EditCar from "./pages/EditCar";
import Account from "./pages/Account";
import Messages from "./pages/Messages";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderReceipt from "./pages/OrderReceipt";
import { ForgotPassword, Login, Register, VerifyEmail } from "./pages/AuthPages";
import { About, Contact, NotFound } from "./pages/InfoPages";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminLogin from "./pages/admin/AdminLogin";
import Dashboard from "./pages/admin/Dashboard";
import AdminCars from "./pages/admin/AdminCars";
import AdminCarEditor from "./pages/admin/AdminCarEditor";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPurchases from "./pages/admin/AdminPurchases";

const user = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

function App() {
  return (
    <Routes>
      {/* ---------- Public website ---------- */}
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="cars" element={<Cars />} />
        <Route path="cars/:id" element={<CarDetails />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />

        <Route path="sell" element={user(<SellCar />)} />
        <Route path="account" element={user(<Account />)} />
        <Route path="account/cars/:id/edit" element={user(<EditCar />)} />
        <Route path="messages" element={user(<Messages />)} />
        <Route path="cart" element={user(<Cart />)} />
        <Route path="checkout" element={user(<Checkout />)} />
        <Route path="orders/:id" element={user(<OrderReceipt />)} />

        {/* Purono link gula notun page e pathai */}
        <Route path="sale" element={<Navigate to="/sell" replace />} />
        <Route path="buy" element={<Navigate to="/cars" replace />} />
        <Route path="buysale" element={<Navigate to="/sell" replace />} />
        <Route path="profile" element={<Navigate to="/account" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="verify-email" element={<VerifyEmail />} />
      <Route path="forgot-password" element={<ForgotPassword />} />

      {/* ---------- Admin panel ---------- */}
      <Route path="admin/login" element={<AdminLogin />} />
      <Route path="adminlogin" element={<Navigate to="/admin/login" replace />} />
      <Route
        path="admin"
        element={
          <ProtectedRoute admin>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="cars" element={<AdminCars />} />
        <Route path="cars/new" element={<AdminCarEditor />} />
        <Route path="cars/:id/edit" element={<AdminCarEditor />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="purchases" element={<AdminPurchases />} />
      </Route>
    </Routes>
  );
}

export default App;
