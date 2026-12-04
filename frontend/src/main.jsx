import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              borderRadius: "14px",
              background: "#0f172a",
              color: "#fff8e1",
              fontSize: "14px",
              fontWeight: 600,
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
