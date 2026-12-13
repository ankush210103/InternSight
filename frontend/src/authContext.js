import React, { createContext, useState, useContext, useEffect } from "react";
import { LOGOUT_EVENT, USER_STORAGE_KEY } from "./services/api";
import { logoutUser } from "./services/authService";

const AuthContext = createContext();

// Read the saved user synchronously so pages know on their first render
// whether someone is logged in (avoids a false "please log in" flash).
const loadSavedUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY)) || null;
  } catch {
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(loadSavedUser);

  // The API client fires this event when the server answers 401 (session expired)
  useEffect(() => {
    const handleForcedLogout = () => setUser(null);
    window.addEventListener(LOGOUT_EVENT, handleForcedLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, handleForcedLogout);
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
  };

  const logout = async () => {
    try {
      await logoutUser(); // clears the httpOnly cookie on the server
    } catch (error) {
      console.error(error);
    }
    setUser(null);
    localStorage.removeItem(USER_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
