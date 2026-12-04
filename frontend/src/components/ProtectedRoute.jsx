import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Login chara (ba admin na hole) ei page e dhukte dibe na.
function ProtectedRoute({ children, admin = false }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate to={admin ? "/admin/login" : "/login"} replace state={{ from: location }} />
    );
  }
  if (admin && !isAdmin) return <Navigate to="/admin/login" replace state={{ from: location }} />;

  return children;
}

export default ProtectedRoute;
