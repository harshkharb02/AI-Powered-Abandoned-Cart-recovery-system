"use client";

import { SessionProvider } from "next-auth/react";

const AuthProvider = ({ children }) => {
  return (
    <SessionProvider 
    refetchOnWindowFocus={false}
   
      // refetchInterval={5 * 60} 
      // refetchOnWindowFocus={false} 
    >
      {children}
    </SessionProvider>
  );
};

export default AuthProvider;
