import axios from 'axios';

const developmentApiUrl = 'http://localhost:5000/api';
const configuredApiUrl = import.meta.env.VITE_API_URL;
const baseURL = configuredApiUrl || (
  import.meta.env.DEV ? developmentApiUrl : undefined
);

if (!baseURL) {
  throw new Error('VITE_API_URL must be configured outside development.');
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});
