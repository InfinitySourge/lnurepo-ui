import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export function useAuth() {
  return useContext(AuthContext);
}
// Roles come from the Entra access token via /auth/me. Showing or hiding a page is UX only:
// the API checks the same role on every request.
export function hasRole(user, role) {
  return Array.isArray(user?.roles) && user.roles.includes(role);
}
