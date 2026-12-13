import api, { getErrorMessage } from "./api";

export const registerUser = async (userData) => {
  try {
    const response = await api.post("/users/register", userData);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Registration failed."));
  }
};

export const loginUser = async (credentials) => {
  try {
    const response = await api.post("/users/login", credentials);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Invalid email or password."));
  }
};

export const logoutUser = async () => {
  try {
    const response = await api.post("/users/logout");
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, "Logout failed."));
  }
};
