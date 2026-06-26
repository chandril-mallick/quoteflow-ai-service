import axios from 'axios';
import { config } from '../config';

/**
 * Pre-configured Axios instance for FastAPI communication.
 * - Base URL from environment config
 * - 10-second timeout to prevent hanging requests
 * - JSON content type headers
 */
const fastapiClient = axios.create({
  baseURL: config.fastapiBaseUrl,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

fastapiClient.interceptors.request.use((reqConfig) => {
  console.log(`[FastAPI Request] ${reqConfig.method?.toUpperCase()} ${reqConfig.baseURL}${reqConfig.url}`);
  return reqConfig;
});

fastapiClient.interceptors.response.use(
  (response) => {
    console.log(`[FastAPI Response] Status: ${response.status}`);
    return response;
  },
  (error) => {
    if (axios.isAxiosError(error)) {
      console.error(`[FastAPI Error] ${error.message}`);
    }
    return Promise.reject(error);
  },
);

export { fastapiClient };
