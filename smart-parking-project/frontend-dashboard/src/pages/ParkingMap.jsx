import React, { useState, useEffect, useRef } from 'react';
import {
  Car,
  Zap,
  Clock,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Play,
  LogOut,
  Bookmark,
  X,
  Brain,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import aiService from '../services/aiService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Générer les places de parking (100 places: 4 zones x 25)
const generateSpots = () => {
  const zones = ['A', 'B', 'C', 'D'];
  const spots = [];
  zones.forEach((zone, zoneIdx) => {
    for (let i = 1; i <= 25; i++) {
      const isEV = i <= 10; // 10 premières places de chaque zone sont EV
      spots.push({
        id: `${zone}${i.toString().padStart(2, '0')}`,
        zone,
        isEV,
        status: 'available', // available, occupied, reserved
        vehicle: null,
        row: zoneIdx,
        col: i - 1
      });
    }
  });
  return spots;
};

// Composant Place de Parking
function ParkingSpot({ spot, onHover, onLeave, onClick, isSelected }) {
  const getStatusColor = () => {
    if (spot.violation) return 'bg-yellow-500 border-yellow-400';
    switch (spot.status) {
      case 'occupied':
        return spot.isCharging ? 'bg-cyan-600 border-cyan-400' : 'bg-red-600 border-red-400';
      case 'reserved':
        return 'bg-blue-600 border-blue-400';
      default:
        return spot.isEV ? 'bg-green-700 border-green-500' : 'bg-green-600 border-green-400';
    }
  };

  const getIcon = () => {
    if (spot.status === 'available') {
      return spot.isEV ? <Zap className="w-4 h-4 text-yellow-300" /> : null;
    }
    if (spot.isCharging) return <Zap className="w-4 h-4 text-yellow-300 animate-pulse" />;
    if (spot.violation) return <AlertTriangle className="w-4 h-4 text-yellow-900" />;
    return <Car className="w-4 h-4 text-white" />;
  };

  return (
    <div
      className={`
        w-12 h-10 rounded-md border-2 flex items-center justify-center cursor-pointer
        transition-all duration-200 hover:scale-110 hover:z-10
        ${getStatusColor()}
        ${isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''}
      `}
      onMouseEnter={() => onHover(spot)}
      onMouseLeave={onLeave}
      onClick={() => onClick(spot)}
    >
      {getIcon()}
    </div>
  );
}

// Composant Tooltip
function SpotTooltip({ spot, position }) {
  if (!spot) return null;

  const formatDuration = (ms) => {
    const mins = Math.floor(ms / 60000);
    return `${mins} min`;
  };

  const formatCost = (mins, isEV) => {
    const rate = isEV ? 0.35 : 0.05; // €/min pour EV charging vs parking
    return (mins * rate).toFixed(2);
  };

  const duration = spot.arrivalTime ? Date.now() - spot.arrivalTime : 0;
  const durationMins = Math.floor(duration / 60000);

  return (
    <div
      className="absolute z-50 bg-slate-800 border border-slate-600 rounded-lg p-4 shadow-xl min-w-64"
      style={{ left: position.x + 20, top: position.y - 10 }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-bold text-white text-lg">{spot.id}</span>
        <span className={`px-2 py-1 rounded text-xs font-medium ${
          spot.status === 'available' ? 'bg-green-500/20 text-green-400' :
          spot.status === 'reserved' ? 'bg-blue-500/20 text-blue-400' :
          'bg-red-500/20 text-red-400'
        }`}>
          {spot.status === 'available' ? 'Libre' : spot.status === 'reserved' ? 'Réservé' : 'Occupé'}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-slate-500">Type:</span>
          {spot.isEV ? (
            <span className="flex items-center gap-1"><Zap className="w-4 h-4 text-yellow-400" /> Borne EV</span>
          ) : (
            <span className="flex items-center gap-1"><Car className="w-4 h-4" /> Standard</span>
          )}
        </div>

        {spot.vehicle && (
          <>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="text-slate-500">Véhicule:</span>
              <span>{spot.vehicle.type === 'ev' ? '🚙 EV' : '🚗 Normal'} - {spot.vehicle.id}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Arrivée: {new Date(spot.arrivalTime).toLocaleTimeString('fr-FR')}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Durée: {formatDuration(duration)}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <DollarSign className="w-4 h-4 text-slate-500" />
              <span>Coût: {formatCost(durationMins, spot.isCharging)} €</span>
            </div>
            {spot.isCharging && (
              <div className="flex items-center gap-2 text-cyan-400">
                <Zap className="w-4 h-4" />
                <span>Énergie: {((duration / 60000) * 0.5).toFixed(1)} kWh</span>
              </div>
            )}
          </>
        )}

        {spot.violation && (
          <div className="flex items-center gap-2 text-yellow-400 mt-2 pt-2 border-t border-slate-700">
            <AlertTriangle className="w-4 h-4" />
            <span>{spot.violation}</span>
          </div>
        )}

        {spot.txStatus && (
          <div className={`flex items-center gap-2 mt-2 pt-2 border-t border-slate-700 ${
            spot.txStatus === 'confirmed' ? 'text-green-400' : 'text-yellow-400'
          }`}>
            {spot.txStatus === 'confirmed' ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4 animate-spin" />}
            <span>TX: {spot.txStatus === 'confirmed' ? `Confirmé (Block ${spot.blockNumber})` : 'En attente...'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ParkingMap() {
  const [spots, setSpots] = useState(generateSpots());
  const [hoveredSpot, setHoveredSpot] = useState(null);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [logs, setLogs] = useState([]);
  const [vehicleType, setVehicleType] = useState('normal'); // 'normal' ou 'ev'
  const [aiPredictions, setAiPredictions] = useState({});
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const containerRef = useRef(null);

  // Fetch AI predictions for zones
  useEffect(() => {
    const fetchAIPredictions = async () => {
      try {
        // Get all predictions at once
        const allPredictions = await aiService.getParkingPredictions('all');
        
        if (allPredictions?.data?.predictions) {
          const predictions = {};
          allPredictions.data.predictions.forEach(pred => {
            predictions[pred.zone] = pred;
          });
          setAiPredictions(predictions);
        } else {
          // Generate mock predictions if AI not available
          const mockData = aiService.generateMockPredictions(spots);
          const predictions = {};
          mockData.predictions.forEach(pred => {
            predictions[pred.zone] = pred;
          });
          setAiPredictions(predictions);
        }
        
        // Get parking recommendation
        const rec = await aiService.getParkingRecommendations();
        if (rec?.data) setAiRecommendation(rec.data);
      } catch (error) {
        console.error('Error fetching AI predictions:', error);
        // Use mock predictions on error
        const mockData = aiService.generateMockPredictions(spots);
        const predictions = {};
        mockData.predictions.forEach(pred => {
          predictions[pred.zone] = pred;
        });
        setAiPredictions(predictions);
      }
    };

    fetchAIPredictions();
    const interval = setInterval(fetchAIPredictions, 60000); // Every minute
    return () => clearInterval(interval);
  }, [spots]);

  // Fetch parking data
  useEffect(() => {
    const fetchSpots = async () => {
      try {
        const res = await fetch(`${API_URL}/parking/spots`);
        if (res.ok) {
          const data = await res.json();
          // Handle different response formats
          const apiSpots = Array.isArray(data.data) ? data.data : 
                          Array.isArray(data) ? data : [];
          
          // IMPORTANT: Reset all spots to available first, then update from API
          // This ensures that when ledger is reset, spots are properly cleared
          setSpots(prev => {
            // Start with fresh spots (all available)
            const newSpots = generateSpots();
            
            // Only update spots that exist in the API response
            apiSpots.forEach(apiSpot => {
              // Convert chaincode spotId (SPOT_A_1) to frontend format (A01)
              const spotId = apiSpot.spotId || apiSpot.id;
              let frontendId = spotId;
              if (spotId && spotId.startsWith('SPOT_')) {
                const parts = spotId.replace('SPOT_', '').split('_');
                if (parts.length === 2) {
                  frontendId = `${parts[0]}${parts[1].padStart(2, '0')}`;
                }
              }
                
                const idx = newSpots.findIndex(s => s.id === frontendId);
                if (idx !== -1) {
                  // Map chaincode status to frontend status
                  let status = 'available';
                  if (apiSpot.status === 'OCCUPIED' || apiSpot.status === 'OCCUPE') status = 'occupied';
                  else if (apiSpot.status === 'RESERVED' || apiSpot.status === 'RESERVE') status = 'reserved';
                  else if (apiSpot.status === 'MAL_GARE') status = 'occupied';
                  
                  // Only update if not available (to show occupied/reserved spots)
                  if (status !== 'available') {
                    newSpots[idx] = { 
                      ...newSpots[idx], 
                      status,
                      vehicleId: apiSpot.vehicleId,
                      vehicle: apiSpot.vehicleId ? { id: apiSpot.vehicleId, type: apiSpot.vehicleType || 'normal' } : null,
                      arrivalTime: apiSpot.arrivalTime || Date.now(),
                      violation: apiSpot.status === 'MAL_GARE' ? 'Mal garé' : null
                    };
                  }
                }
              });
              return newSpots;
            });
        }
      } catch (error) {
        console.error('Error fetching spots:', error);
      }
    };

    fetchSpots();
    const interval = setInterval(fetchSpots, 3000);
    return () => clearInterval(interval);
  }, []);

  const addLog = (message, type = 'info') => {
    const time = new Date().toLocaleTimeString('fr-FR');
    setLogs(prev => [...prev.slice(-50), { time, message, type }]);
  };

  const handleHover = (spot, e) => {
    setHoveredSpot(spot);
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({ x: e?.clientX - rect.left || 0, y: e?.clientY - rect.top || 0 });
    }
  };

  // Actions blockchain
  const handleReserve = async () => {
    if (!selectedSpot || selectedSpot.status !== 'available') return;
    
    addLog(`TX: Réservation ${selectedSpot.id}...`, 'pending');
    
    try {
      const res = await fetch(`${API_URL}/parking/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spotId: selectedSpot.id,
          userId: `USER_${Date.now()}`,
          duration: 60,
          paymentMethod: 'card'
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        addLog(`✅ Réservation ${selectedSpot.id} -> CONFIRMED (Block ${data.data?.blockNumber || '?'})`, 'success');
        setSpots(prev => prev.map(s => 
          s.id === selectedSpot.id 
            ? { ...s, status: 'reserved', txStatus: 'confirmed', blockNumber: data.data?.blockNumber }
            : s
        ));
      } else {
        addLog(`❌ Échec réservation: ${data.error}`, 'error');
      }
    } catch (error) {
      addLog(`❌ Erreur: ${error.message}`, 'error');
    }
    
    setSelectedSpot(null);
  };

  const handleArrive = async () => {
    if (!selectedSpot) return;
    if (selectedSpot.status === 'occupied') {
      addLog(`⚠️ Place ${selectedSpot.id} déjà occupée`, 'warning');
      return;
    }
    
    const vehicleId = `${vehicleType.toUpperCase()}_${Date.now().toString(36)}`;
    addLog(`TX: Arrivée ${vehicleType === 'ev' ? '🚙 EV' : '🚗'} sur ${selectedSpot.id}...`, 'pending');
    
    try {
      const res = await fetch(`${API_URL}/parking/occupy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spotId: selectedSpot.id,
          vehicleId,
          vehicleType
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        const isCharging = vehicleType === 'ev' && selectedSpot.isEV;
        
        // Check EV violation from blockchain response
        const evViolation = data.data?.evViolation || (vehicleType !== 'ev' && selectedSpot.isEV);
        const priceMultiplier = data.data?.priceMultiplier || 1;
        const violation = evViolation ? `Véhicule non-EV sur borne EV - Pénalité x${priceMultiplier}` : null;
        
        addLog(`✅ Arrivée ${vehicleId} sur ${selectedSpot.id} -> CONFIRMED (Block ${data.data?.blockNumber || '?'})`, 'success');
        
        if (evViolation) {
          addLog(`⚠️ INFRACTION EV: Véhicule ${vehicleType.toUpperCase()} sur place EV - Pénalité x${priceMultiplier} appliquée!`, 'warning');
        }
        
        if (isCharging) {
          // Start charging
          await fetch(`${API_URL}/charging/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              stationId: selectedSpot.id,
              vehicleId,
              targetKwh: 30
            })
          });
          addLog(`⚡ Début de charge pour ${vehicleId}`, 'info');
        }
        
        setSpots(prev => prev.map(s => 
          s.id === selectedSpot.id 
            ? { 
                ...s, 
                status: 'occupied', 
                vehicle: { id: vehicleId, type: vehicleType },
                arrivalTime: Date.now(),
                isCharging,
                violation,
                evViolation,
                priceMultiplier,
                txStatus: 'confirmed',
                blockNumber: data.data?.blockNumber
              }
            : s
        ));
      } else {
        addLog(`❌ Échec: ${data.error}`, 'error');
      }
    } catch (error) {
      addLog(`❌ Erreur: ${error.message}`, 'error');
    }
    
    setSelectedSpot(null);
  };

  const handleDepart = async () => {
    if (!selectedSpot || selectedSpot.status !== 'occupied') return;
    
    addLog(`TX: Départ de ${selectedSpot.id}...`, 'pending');
    
    try {
      if (selectedSpot.isCharging) {
        await fetch(`${API_URL}/charging/stop`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stationId: selectedSpot.id })
        });
        addLog(`⚡ Fin de charge`, 'info');
      }
      
      const res = await fetch(`${API_URL}/parking/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spotId: selectedSpot.id })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        // Get cost from blockchain response (receipt)
        const receipt = data.data?.receipt || data.data?.session || {};
        const durationMins = receipt.durationMinutes || Math.floor((Date.now() - selectedSpot.arrivalTime) / 60000);
        const totalCost = receipt.totalCost || 0;
        const malGarePenalty = receipt.malGarePenalty || 0;
        const evViolationPenalty = receipt.evViolationPenalty || 0;
        const totalPenalties = malGarePenalty + evViolationPenalty;
        
        let logMsg = `✅ Départ ${selectedSpot.id} -> CONFIRMED. Durée: ${durationMins}min, Coût: ${totalCost.toFixed(2)} MAD`;
        if (totalPenalties > 0) {
          logMsg += ` (dont ${totalPenalties.toFixed(2)} MAD de pénalités)`;
        }
        addLog(logMsg, 'success');
        
        setSpots(prev => prev.map(s => 
          s.id === selectedSpot.id 
            ? { ...s, status: 'available', vehicle: null, arrivalTime: null, isCharging: false, violation: null, txStatus: null }
            : s
        ));
      } else {
        addLog(`❌ Échec: ${data.error}`, 'error');
      }
    } catch (error) {
      addLog(`❌ Erreur: ${error.message}`, 'error');
    }
    
    setSelectedSpot(null);
  };

  // Signaler un véhicule mal garé
  const handleMalGare = async () => {
    if (!selectedSpot || selectedSpot.status !== 'occupied') return;
    
    addLog(`TX: Signalement mal garé ${selectedSpot.id}...`, 'pending');
    
    try {
      const res = await fetch(`${API_URL}/parking/spots/${selectedSpot.id}/malgare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spotId: selectedSpot.id,
          agentId: `AGENT_${Date.now()}`,
          vehicleId: selectedSpot.vehicle?.id || `VEH_${selectedSpot.id}`,
          description: 'Véhicule mal garé - signalé depuis le simulateur'
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        addLog(`⚠️ MAL GARÉ ${selectedSpot.id} -> CONFIRMED. Pénalité x3 appliquée!`, 'warning');
        
        setSpots(prev => prev.map(s => 
          s.id === selectedSpot.id 
            ? { ...s, violation: 'Mal garé - Pénalité x3', txStatus: 'confirmed' }
            : s
        ));
      } else {
        addLog(`❌ Échec: ${data.error}`, 'error');
      }
    } catch (error) {
      addLog(`❌ Erreur: ${error.message}`, 'error');
    }
    
    setSelectedSpot(null);
  };

  // Reset all spots
  const handleReset = async () => {
    if (!window.confirm('⚠️ Réinitialiser toutes les places?\nToutes les réservations et occupations seront effacées.')) {
      return;
    }
    
    addLog(`🔄 Réinitialisation du ledger...`, 'pending');
    
    try {
      const res = await fetch(`${API_URL}/parking/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const data = await res.json();
      
      if (res.ok) {
        addLog(`✅ Ledger réinitialisé - 100 places disponibles`, 'success');
        
        // Reset local state
        setSpots(generateSpots());
        setSelectedSpot(null);
      } else {
        addLog(`❌ Échec: ${data.error}`, 'error');
      }
    } catch (error) {
      addLog(`❌ Erreur: ${error.message}`, 'error');
    }
  };

  // Stats
  const stats = {
    total: spots.length,
    available: spots.filter(s => s.status === 'available').length,
    occupied: spots.filter(s => s.status === 'occupied').length,
    reserved: spots.filter(s => s.status === 'reserved').length,
    charging: spots.filter(s => s.isCharging).length,
    violations: spots.filter(s => s.violation).length
  };

  const zones = ['A', 'B', 'C', 'D'];

  return (
    <div className="flex gap-6 h-full" ref={containerRef}>
      {/* Map principale */}
      <div className="flex-1 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Parking & EV Charging Map</h1>
            <p className="text-slate-400">Vue en temps réel des places</p>
          </div>
          
          {/* Légende */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-600 rounded" /> <span className="text-slate-400">Libre</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-700 rounded flex items-center justify-center">
                <Zap className="w-3 h-3 text-yellow-300" />
              </div>
              <span className="text-slate-400">EV</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-600 rounded" /> <span className="text-slate-400">Réservé</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-600 rounded" /> <span className="text-slate-400">Occupé</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-cyan-600 rounded" /> <span className="text-slate-400">En charge</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded" /> <span className="text-slate-400">Infraction</span>
            </div>
          </div>
        </div>

        {/* Stats rapides */}
        <div className="grid grid-cols-6 gap-3">
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-white">{stats.total}</div>
            <div className="text-xs text-slate-400">Total</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-green-400">{stats.available}</div>
            <div className="text-xs text-slate-400">Libres</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-red-400">{stats.occupied}</div>
            <div className="text-xs text-slate-400">Occupés</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-blue-400">{stats.reserved}</div>
            <div className="text-xs text-slate-400">Réservés</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-cyan-400">{stats.charging}</div>
            <div className="text-xs text-slate-400">En charge</div>
          </div>
          <div className="bg-slate-800 rounded-lg p-3 text-center">
            <div className="text-2xl font-bold text-yellow-400">{stats.violations}</div>
            <div className="text-xs text-slate-400">Infractions</div>
          </div>
        </div>

        {/* Grille de parking */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="space-y-4">
            {zones.map((zone, zoneIdx) => (
              <div key={zone} className="flex items-center gap-4">
                <div className="w-8 h-8 bg-slate-700 rounded flex items-center justify-center text-white font-bold">
                  {zone}
                </div>
                <div className="flex gap-1 flex-wrap">
                  {spots.filter(s => s.zone === zone).map(spot => (
                    <ParkingSpot
                      key={spot.id}
                      spot={spot}
                      isSelected={selectedSpot?.id === spot.id}
                      onHover={(s) => handleHover(s, window.event)}
                      onLeave={() => setHoveredSpot(null)}
                      onClick={setSelectedSpot}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          {/* Indications zones */}
          <div className="mt-4 pt-4 border-t border-slate-700 text-sm text-slate-500">
            <span className="mr-4">Zone A-B: Standard + EV</span>
            <span className="mr-4">Zone C-D: Standard + EV</span>
            <span className="text-yellow-500">⚡ 10 bornes EV par zone</span>
          </div>
        </div>

        {/* Tooltip */}
        <SpotTooltip spot={hoveredSpot} position={tooltipPos} />
      </div>

      {/* Panneau Simulation */}
      <div className="w-80 space-y-4">
        {/* AI Smart Recommendation Widget - Enhanced with actionable insights */}
        <div className="bg-gradient-to-br from-purple-900/40 to-slate-800 rounded-xl p-5 border border-purple-500/30">
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-400" />
            Assistant AI Parking
          </h3>
          
          {/* Best Zone Recommendation based on vehicle type */}
          {(() => {
            // Calculate real-time stats per zone
            const zoneData = ['A', 'B', 'C', 'D'].map(zone => {
              const zoneSpots = spots.filter(s => s.zone === zone);
              const available = zoneSpots.filter(s => s.status === 'available').length;
              const evAvailable = zoneSpots.filter(s => s.status === 'available' && s.isEV).length;
              const total = zoneSpots.length;
              // Pricing per zone (MAD/heure)
              const prices = { A: { std: 15, ev: 20 }, B: { std: 10, ev: 15 }, C: { std: 8, ev: 12 }, D: { std: 5, ev: 8 } };
              const price = vehicleType === 'ev' ? prices[zone].ev : prices[zone].std;
              return { zone, available, evAvailable, total, price, occupancy: ((total - available) / total * 100).toFixed(0) };
            });
            
            // Find best zone for current vehicle type
            const bestZone = vehicleType === 'ev' 
              ? zoneData.filter(z => z.evAvailable > 0).sort((a, b) => a.price - b.price)[0]
              : zoneData.filter(z => z.available > 0).sort((a, b) => a.price - b.price)[0];
            
            const evOnStdWarning = vehicleType === 'ev' && bestZone && bestZone.evAvailable === 0;
            
            return (
              <div className="space-y-3">
                {/* Vehicle Type Indicator */}
                <div className="flex items-center gap-2 text-sm bg-slate-700/50 rounded-lg p-2">
                  <span className="text-slate-400">Véhicule:</span>
                  <span className={`font-bold ${vehicleType === 'ev' ? 'text-yellow-400' : 'text-blue-400'}`}>
                    {vehicleType === 'ev' ? '⚡ Électrique' : '🚗 Normal'}
                  </span>
                </div>
                
                {/* Best Zone Recommendation */}
                {bestZone ? (
                  <div className="bg-green-900/30 border border-green-500/30 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-green-400 font-semibold">✨ Recommandation</span>
                    </div>
                    <div className="text-white">
                      <span className="text-2xl font-bold text-green-400">Zone {bestZone.zone}</span>
                      <span className="text-slate-400 ml-2">({bestZone.available} places libres)</span>
                    </div>
                    <div className="text-sm text-slate-300 mt-1">
                      💰 <span className="text-green-400 font-semibold">{bestZone.price} MAD/h</span>
                      {vehicleType === 'ev' && <span className="text-yellow-400 ml-2">⚡ {bestZone.evAvailable} bornes EV</span>}
                    </div>
                  </div>
                ) : (
                  <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-3">
                    <span className="text-red-400">⚠️ Aucune place disponible</span>
                  </div>
                )}
                
                {/* EV Warning if no EV spots available */}
                {evOnStdWarning && (
                  <div className="bg-yellow-900/30 border border-yellow-500/30 rounded-lg p-2 text-xs">
                    <span className="text-yellow-400">⚠️ Pas de borne EV libre. Places standard disponibles.</span>
                  </div>
                )}
                
                {/* Penalty Warning for EV */}
                {vehicleType === 'normal' && (
                  <div className="bg-orange-900/20 border border-orange-500/20 rounded-lg p-2 text-xs">
                    <span className="text-orange-300">⚠️ Évitez places EV (1-10): <span className="font-bold text-red-400">Pénalité x3!</span></span>
                  </div>
                )}
                
                {/* Zone Comparison */}
                <div className="mt-3">
                  <div className="text-xs text-slate-400 mb-2">Tarifs par zone (MAD/h)</div>
                  <div className="grid grid-cols-2 gap-2">
                    {zoneData.map(z => (
                      <div key={z.zone} className={`rounded p-2 text-center ${
                        bestZone?.zone === z.zone ? 'bg-green-900/40 border border-green-500/30' : 'bg-slate-700/50'
                      }`}>
                        <div className="text-xs text-slate-400">Zone {z.zone}</div>
                        <div className="text-sm font-bold text-white">{z.price} MAD</div>
                        <div className={`text-xs ${z.available > 5 ? 'text-green-400' : z.available > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {z.available}/{z.total} libres
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Cost Estimate */}
                {bestZone && (
                  <div className="bg-slate-700/30 rounded-lg p-2 text-sm">
                    <div className="text-slate-400 text-xs mb-1">Estimation coût (Zone {bestZone.zone})</div>
                    <div className="flex justify-between text-slate-300">
                      <span>30 min:</span><span className="font-semibold">{(bestZone.price / 2).toFixed(2)} MAD</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>1 heure:</span><span className="font-semibold">{bestZone.price.toFixed(2)} MAD</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>2 heures:</span><span className="font-semibold">{(bestZone.price * 2).toFixed(2)} MAD</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">🎮 Simulation</h3>
          
          {/* Sélection type véhicule */}
          <div className="mb-4">
            <label className="text-sm text-slate-400 mb-2 block">Type de véhicule</label>
            <div className="flex gap-2">
              <button
                onClick={() => setVehicleType('normal')}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  vehicleType === 'normal' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                <Car className="w-4 h-4" /> Normal
              </button>
              <button
                onClick={() => setVehicleType('ev')}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors ${
                  vehicleType === 'ev' 
                    ? 'bg-yellow-600 text-white' 
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                <Zap className="w-4 h-4" /> EV
              </button>
            </div>
          </div>

          {/* Place sélectionnée */}
          {selectedSpot && (
            <div className="mb-4 p-3 bg-slate-700 rounded-lg">
              <div className="text-sm text-slate-400">Place sélectionnée</div>
              <div className="text-xl font-bold text-white flex items-center gap-2">
                {selectedSpot.id}
                {selectedSpot.isEV && <Zap className="w-4 h-4 text-yellow-400" />}
              </div>
              <div className="text-sm text-slate-400">
                Statut: {selectedSpot.status === 'available' ? '🟢 Libre' : 
                        selectedSpot.status === 'reserved' ? '🔵 Réservé' : '🔴 Occupé'}
              </div>
            </div>
          )}

          {/* Boutons d'action */}
          <div className="space-y-2">
            <button
              onClick={handleReserve}
              disabled={!selectedSpot || selectedSpot.status !== 'available'}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Bookmark className="w-5 h-5" /> Réserver
            </button>
            
            <button
              onClick={handleArrive}
              disabled={!selectedSpot || selectedSpot.status === 'occupied'}
              className="w-full py-3 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-5 h-5" /> Arrivée
            </button>
            
            <button
              onClick={handleDepart}
              disabled={!selectedSpot || selectedSpot.status !== 'occupied'}
              className="w-full py-3 bg-red-600 hover:bg-red-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-5 h-5" /> Départ
            </button>
            
            <button
              onClick={handleMalGare}
              disabled={!selectedSpot || selectedSpot.status !== 'occupied' || selectedSpot.violation}
              className="w-full py-3 bg-yellow-600 hover:bg-yellow-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <AlertTriangle className="w-5 h-5" /> Signaler Mal Garé
            </button>
            
            {/* Séparateur */}
            <div className="border-t border-slate-600 my-3"></div>
            
            {/* Bouton Reset */}
            <button
              onClick={handleReset}
              className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-lg flex items-center justify-center gap-2 transition-colors text-sm"
            >
              🔄 Réinitialiser Ledger
            </button>
          </div>

          {!selectedSpot && (
            <p className="text-sm text-slate-500 mt-3 text-center">
              Cliquez sur une place pour la sélectionner
            </p>
          )}
        </div>

        {/* Log de simulation */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 max-h-80 overflow-hidden flex flex-col">
          <h3 className="text-lg font-semibold text-white mb-3">📋 Log Blockchain</h3>
          <div className="flex-1 overflow-y-auto space-y-1 font-mono text-xs">
            {logs.length === 0 ? (
              <p className="text-slate-500">Aucune transaction...</p>
            ) : (
              logs.slice().reverse().map((log, i) => (
                <div
                  key={i}
                  className={`py-1 ${
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'warning' ? 'text-yellow-400' :
                    log.type === 'pending' ? 'text-blue-400' :
                    'text-slate-400'
                  }`}
                >
                  <span className="text-slate-600">[{log.time}]</span> {log.message}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
