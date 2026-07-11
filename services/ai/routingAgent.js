import axios from 'axios';
import UserModel from '../../models/User.js';
import { calculateDistance } from './needDiscoveryAgent.js';

// Helper: Calculate OSRM route or fallback simulated route
export async function getRoute(pickup, drop, driverLoc = null) {
  const pLat = pickup?.latitude;
  const pLng = pickup?.longitude;
  const dLat = drop?.latitude;
  const dLng = drop?.longitude;

  let osrmUrl;
  if (driverLoc && typeof driverLoc.latitude === 'number' && typeof driverLoc.longitude === 'number') {
    if (pLat && pLng && dLat && dLng) {
      // 3-point route: Driver -> Pickup -> Drop
      osrmUrl = `https://router.project-osrm.org/route/v1/driving/${driverLoc.longitude},${driverLoc.latitude};${pLng},${pLat};${dLng},${dLat}?overview=full&geometries=geojson`;
    } else if (pLat && pLng) {
      // 2-point route: Driver -> Drop (here pickup is the drop destination)
      osrmUrl = `https://router.project-osrm.org/route/v1/driving/${driverLoc.longitude},${driverLoc.latitude};${pLng},${pLat}?overview=full&geometries=geojson`;
    }
  } else {
    // 2-point route: Pickup -> Drop
    osrmUrl = `https://router.project-osrm.org/route/v1/driving/${pLng},${pLat};${dLng},${dLat}?overview=full&geometries=geojson`;
  }

  try {
    const response = await axios.get(osrmUrl, { timeout: 3000 });
    
    if (response.data && response.data.routes && response.data.routes[0]) {
      const dataRoute = response.data.routes[0];
      const distanceKm = Number((dataRoute.distance / 1000).toFixed(1));
      const durationMin = Math.round(dataRoute.duration / 60);
      
      const coords = dataRoute.geometry.coordinates.map(coord => ({
        latitude: coord[1],
        longitude: coord[0]
      }));

      return {
        distance: distanceKm,
        duration: durationMin,
        route: coords
      };
    }
  } catch (err) {
    console.warn('OSRM routing request failed, using simulated routing path:', err.message);
  }

  // Fallback: Simulated Street-Following Path Interpolator
  const dist = calculateDistance(
    driverLoc ? driverLoc.latitude : (pLat || 12.9715),
    driverLoc ? driverLoc.longitude : (pLng || 77.5946),
    dLat || pLat || 12.9784,
    dLng || pLng || 77.5902
  );
  const speedKmph = 30; // avg city speed
  const durationMin = Math.round((dist / speedKmph) * 60) + 10;

  const points = [];
  if (driverLoc && typeof driverLoc.latitude === 'number' && typeof driverLoc.longitude === 'number') {
    if (pLat && pLng && dLat && dLng) {
      // Interpolate Driver -> Pickup
      const steps1 = 4;
      for (let i = 0; i < steps1; i++) {
        const fraction = i / steps1;
        const lat = driverLoc.latitude + (pLat - driverLoc.latitude) * fraction;
        const lng = driverLoc.longitude + (pLng - driverLoc.longitude) * fraction;
        points.push({ latitude: lat, longitude: lng });
      }
      // Interpolate Pickup -> Drop
      const steps2 = 6;
      for (let i = 0; i <= steps2; i++) {
        const fraction = i / steps2;
        const lat = pLat + (dLat - pLat) * fraction;
        const lng = pLng + (dLng - pLng) * fraction;
        points.push({ latitude: lat, longitude: lng });
      }
    } else if (pLat && pLng) {
      // Interpolate Driver -> Drop (pLat/pLng is destination)
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const fraction = i / steps;
        const lat = driverLoc.latitude + (pLat - driverLoc.latitude) * fraction;
        const lng = driverLoc.longitude + (pLng - driverLoc.longitude) * fraction;
        points.push({ latitude: lat, longitude: lng });
      }
    }
  } else {
    // Interpolate Pickup -> Drop
    const steps = 6;
    const fallbackPLat = pLat || 12.9715;
    const fallbackPLng = pLng || 77.5946;
    const fallbackDLat = dLat || 12.9784;
    const fallbackDLng = dLng || 77.5902;
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      const lat = fallbackPLat + (fallbackDLat - fallbackPLat) * fraction;
      const lng = fallbackPLng + (fallbackDLng - fallbackPLng) * fraction;
      points.push({ latitude: lat, longitude: lng });
    }
  }

  return {
    distance: Number(dist.toFixed(1)),
    duration: durationMin,
    route: points
  };
}

/**
 * Routing Agent
 * Ranks and chooses the best delivery partner using MongoDB data, calculates route and ETA.
 */
export async function assignDeliveryRider(donorLocation, dropLocation) {
  try {
    console.log('🗺️ Routing Agent: Assigning best delivery partner...');

    const donorLoc = donorLocation || { latitude: 12.9715, longitude: 77.5946 };
    const dropLoc = dropLocation || { latitude: 12.9784, longitude: 77.5902 };

    // 1. Fetch available drivers from database
    const drivers = await UserModel.find({ role: 'delivery' });
    
    if (!drivers || drivers.length === 0) {
      return {
        success: false,
        message: 'No delivery partners found in MongoDB.'
      };
    }

    const ratedDrivers = [];

    // 2. Score drivers
    for (const driver of drivers) {
      const driverLoc = driver.location || { latitude: 12.9740, longitude: 77.5960 };
      
      // Calculate distance between driver and donor
      const distanceToDonor = calculateDistance(
        driverLoc.latitude,
        driverLoc.longitude,
        donorLoc.latitude,
        donorLoc.longitude
      );

      // Score = distance + availability_penalty + workload_penalty
      const availabilityPenalty = driver.availability ? 0 : 1000;
      const workloadPenalty = (driver.currentDeliveries || 0) * 10;
      
      const score = distanceToDonor + availabilityPenalty + workloadPenalty;

      ratedDrivers.push({
        driver,
        distanceToDonor,
        score
      });
    }

    // Sort by score ascending (lowest score is best match)
    ratedDrivers.sort((a, b) => a.score - b.score);
    const bestChoice = ratedDrivers[0];
    const selectedDriver = bestChoice.driver;

    // 3. Calculate route from Driver -> Donor -> NGO
    const routeDetails = await getRoute(donorLoc, dropLoc, selectedDriver.location);

    // Calculate total ETA (Driver to Donor + Donor to NGO)
    // Driver to Donor time estimated at 2 mins per km
    const driverToDonorTime = Math.round(bestChoice.distanceToDonor * 2);
    const totalDurationMin = routeDetails.duration + driverToDonorTime;

    console.log(`✅ Routing Agent completed: Assigned ${selectedDriver.name} with score ${bestChoice.score.toFixed(2)}`);

    return {
      success: true,
      data: {
        driver: {
          _id: selectedDriver._id,
          name: selectedDriver.name,
          phone: selectedDriver.phone,
          vehicle: selectedDriver.vehicle || 'Bike',
          location: selectedDriver.location
        },
        pickupLocation: donorLoc,
        dropLocation: dropLoc,
        estimatedTime: `${totalDurationMin} mins`,
        routeDistance: `${routeDetails.distance} km`,
        routePoints: routeDetails.routePoints || routeDetails.route
      }
    };
  } catch (error) {
    console.error('❌ Routing Agent Error:', error);
    return {
      success: false,
      message: error.message || 'Routing assignment failed due to server error.'
    };
  }
}
