import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error.response?.data || error);
  }
);

// Parking API
export const parkingApi = {
  getAllSpots: () => api.get('/parking/spots'),
  getSpot: (spotId) => api.get(`/parking/spots/${spotId}`),
  reserveSpot: (spotId, userId) => api.post(`/parking/spots/${spotId}/reserve`, { userId }),
  occupySpot: (spotId, userId) => api.post(`/parking/spots/${spotId}/occupy`, { userId }),
  liberateSpot: (spotId) => api.post(`/parking/spots/${spotId}/liberate`),
  getStats: () => api.get('/parking/stats'),
  initLedger: () => api.post('/parking/init')
};

// Charging API
export const chargingApi = {
  getAllStations: () => api.get('/charging/stations'),
  getStation: (stationId) => api.get(`/charging/stations/${stationId}`),
  startCharging: (stationId, userId) => api.post(`/charging/stations/${stationId}/start`, { userId }),
  stopCharging: (stationId) => api.post(`/charging/stations/${stationId}/stop`),
  getStats: () => api.get('/charging/stats'),
  initLedger: () => api.post('/charging/init')
};

// Experiments API
export const experimentsApi = {
  getAll: () => api.get('/experiments'),
  getCurrent: () => api.get('/experiments/current'),
  getConfig: () => api.get('/experiments/config'),
  modifyConfig: (config) => api.post('/experiments/config', config),
  recordBaseline: () => api.post('/experiments/baseline'),
  start: (data) => api.post('/experiments/start', data),
  complete: () => api.post('/experiments/complete'),
  cancel: () => api.delete('/experiments/current'),
  get: (id) => api.get(`/experiments/${id}`),
  export: (id) => api.post(`/experiments/${id}/export`)
};

// Metrics API
export const metricsApi = {
  getAll: () => api.get('/metrics'),
  getSummary: () => api.get('/metrics/summary'),
  getTPS: () => api.get('/metrics/tps'),
  getLatency: () => api.get('/metrics/latency'),
  getThroughput: () => api.get('/metrics/throughput'),
  getBlocks: () => api.get('/metrics/blocks'),
  getHistory: (period, interval) => api.get('/metrics/history', { params: { period, interval } }),
  reset: () => api.post('/metrics/reset')
};

// Simulator API
export const simulatorApi = {
  getStatus: () => api.get('/simulator/status'),
  getStats: () => api.get('/simulator/stats'),
  start: (config) => api.post('/simulator/start', config),
  stop: () => api.post('/simulator/stop'),
  updateConfig: (config) => api.post('/simulator/config', config),
  burst: (count, type) => api.post('/simulator/burst', { count, type }),
  reset: () => api.post('/simulator/reset')
};

export default api;
