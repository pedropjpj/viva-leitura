import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up listener BEFORE getSession (per Supabase best practice).
    // Importante: ignorar TOKEN_REFRESHED quando o usuário continua o mesmo,
    // para não recriar a referência de `user` a cada refresh (evita
    // re-subscribes em cadeia e tempestade de requisições).
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession((prev) => {
        if (event === "TOKEN_REFRESHED" && prev?.user?.id === s?.user?.id) {
          return prev;
        }
        if (prev?.user?.id === s?.user?.id && prev?.access_token === s?.access_token) {
          return prev;
        }
        return s;
      });
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession((prev) => (prev?.access_token === s?.access_token ? prev : s));
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
