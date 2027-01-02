import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/api/client";

const WalletContext = createContext(null);
export const useWallet = () => useContext(WalletContext);

export function WalletProvider({ children }) {
  const [wallet, setWallet] = useState(null);

  // Paid feature ke baad bhi isi se balance taaza hoga
  const reload = useCallback(
    () =>
      api("/credits")
        .then(setWallet)
        .catch(() => {}),
    [],
  );
  useEffect(() => {
    reload();
  }, [reload]);

  const claim = async () => {
    await api("/credits/claim", { method: "POST" }).catch(() => {});
    await reload();
  };

  return (
    <WalletContext.Provider value={{ wallet, reload, claim }}>
      {children}
    </WalletContext.Provider>
  );
}
