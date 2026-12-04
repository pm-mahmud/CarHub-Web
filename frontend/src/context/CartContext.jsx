/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import { useAuth } from "./AuthContext";

const EMPTY = { items: [], count: 0, total: 0 };
const CartContext = createContext(null);

// Login kora user er cart — server e thake, tai onno device e o eki cart.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return setCart(EMPTY);
    setLoading(true);
    try {
      const { data } = await http.get("/cart");
      setCart(data);
    } catch {
      setCart(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = useCallback(async (carId) => {
    try {
      const { data } = await http.post("/cart", { carId });
      setCart(data);
      toast.success("Added to cart 🛒");
      return true;
    } catch (err) {
      toast.error(errorMessage(err, "Could not add to cart"));
      return false;
    }
  }, []);

  const remove = useCallback(async (carId) => {
    try {
      const { data } = await http.delete(`/cart/${carId}`);
      setCart(data);
    } catch (err) {
      toast.error(errorMessage(err, "Could not remove"));
    }
  }, []);

  const inCart = useCallback((carId) => cart.items.some((i) => i.id === carId), [cart.items]);

  return (
    <CartContext.Provider value={{ ...cart, loading, refresh, add, remove, inCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
