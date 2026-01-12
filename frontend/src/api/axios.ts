import axios from 'axios';

// This will use the VITE_API_BASE_URL from the .env file in production,
// and default to the local server for development.
const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
});

export default instance;
