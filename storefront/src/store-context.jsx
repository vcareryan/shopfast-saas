import { createContext, useContext, useEffect, useState } from "react";
import { StoreAPI } from "./api.js";

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    StoreAPI.getStore()
      .then((s) => {
        setStore(s);
        // apply the tenant's brand color as a CSS variable
        document.documentElement.style.setProperty("--brand", s.themeColor || "#1C1C1C");
        document.title = s.name;
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <StoreContext.Provider value={{ store, error }}>{children}</StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
