"use client";

import { useState } from "react";
import { Provider } from "react-redux";
import { store } from "./store";
import { setUser, AuthUser } from "./features/authSlice";

export default function StoreProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser?: AuthUser | null;
}) {
  const [appStore] = useState(() => {
    const s = store();
    if (initialUser) {
      s.dispatch(setUser(initialUser));
    }
    return s;
  });

  return <Provider store={appStore}>{children}</Provider>;
}