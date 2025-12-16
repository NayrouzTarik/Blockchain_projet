import { create } from 'zustand';

// Main application store
export const useStore = create((set, get) => ({
  // Connection state
  isConnected: false,
  setConnected: (status) => set({ isConnected: status }),

  // Metrics
  metrics: {
    tps: 0,
    averageLatency: 0,
    p50Latency: 0,
    p95Latency: 0,
    p99Latency: 0,
    totalTransactions: 0,
    successfulTransactions: 0,
    failedTransactions: 0,
    successRate: 100,
    tpsHistory: []
  },
  setMetrics: (metrics) => set({ metrics }),

  // Parking data
  parkingSpots: [],
  setParkingSpots: (spots) => set({ parkingSpots: spots }),
  updateParkingSpot: (spotId, updates) => set((state) => ({
    parkingSpots: state.parkingSpots.map(spot =>
      spot.spotId === spotId ? { ...spot, ...updates } : spot
    )
  })),

  // Charging stations
  chargingStations: [],
  setChargingStations: (stations) => set({ chargingStations: stations }),
  updateChargingStation: (stationId, updates) => set((state) => ({
    chargingStations: state.chargingStations.map(station =>
      station.stationId === stationId ? { ...station, ...updates } : station
    )
  })),

  // Experiments
  experiments: [],
  currentExperiment: null,
  setExperiments: (experiments) => set({ experiments }),
  setCurrentExperiment: (experiment) => set({ currentExperiment: experiment }),
  addExperiment: (experiment) => set((state) => ({
    experiments: [...state.experiments, experiment]
  })),

  // Simulator
  simulatorStatus: {
    isRunning: false,
    config: {
      eventsPerSecond: 1,
      parkingProbability: 0.7
    },
    stats: {
      totalEvents: 0,
      parkingEvents: 0,
      chargingEvents: 0
    }
  },
  setSimulatorStatus: (status) => set({ simulatorStatus: status }),

  // Events log (for real-time visualization)
  events: [],
  addEvent: (event) => set((state) => ({
    events: [event, ...state.events].slice(0, 100) // Keep last 100 events
  })),
  clearEvents: () => set({ events: [] }),

  // Reset all parking/charging data (when ledger is reset)
  resetParkingData: () => set({
    parkingSpots: [],
    chargingStations: [],
    events: [],
    metrics: {
      tps: 0,
      averageLatency: 0,
      p50Latency: 0,
      p95Latency: 0,
      p99Latency: 0,
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      successRate: 100,
      tpsHistory: []
    }
  }),

  // Blockchain config
  blockchainConfig: {
    batchTimeout: '2s',
    maxMessageCount: 10,
    absoluteMaxBytes: '512 KB'
  },
  setBlockchainConfig: (config) => set({ blockchainConfig: config })
}));

export default useStore;
