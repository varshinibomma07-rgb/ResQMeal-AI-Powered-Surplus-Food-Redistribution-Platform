import NGOModel from '../../models/NGO.js';

// Haversine formula to calculate distance in km
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const d = R * c; // Distance in km
  return Number(d.toFixed(2));
}

/**
 * Need Discovery Agent
 * Retrieves NGOs from MongoDB, calculates Haversine distance, ranks them, and returns top 5.
 * Returns { success: true, data: Array<NGO> } or { success: false, message }
 */
export async function discoverNeeds(foodLocation, quantity, foodType, servings = 10) {
  console.log("\n===============================");
  console.log("NEED DISCOVERY AGENT STARTED");
  console.log("===============================\n");

  try {
    // 1. Fetch registered NGOs from database
    const ngos = await NGOModel.find({ availability: true });
    
    if (!ngos || ngos.length === 0) {
      return {
        success: true,
        data: []
      };
    }

    // 2. Map, enrich and calculate scores for each NGO
    const matchedNgos = ngos.map(ngo => {
      const distance = calculateDistance(
        foodLocation.latitude,
        foodLocation.longitude,
        ngo.location.latitude,
        ngo.location.longitude
      );

      // Extract or dynamically assign required meals, capacity, and urgency score
      const requiredMeals = ngo.requiredMeals || Math.floor(Math.random() * 60) + 15; // default 15-75
      const currentCapacity = ngo.capacity || 50; 
      const urgencyScore = ngo.urgencyScore || Math.floor(Math.random() * 10) + 1; // 1 to 10 scale

      // Ranking logic:
      // - Higher urgency is better: (urgencyScore * 10) -> max 100 points
      // - Closer distance is better: max 100 points, -8 points per km
      // - Proximity to required meals: we prefer NGOs whose requirement matches or exceeds servings
      const distancePoints = Math.max(0, 100 - (distance * 8));
      const urgencyPoints = urgencyScore * 10;
      const capacityMatchPoints = currentCapacity >= servings ? 50 : 20;
      const requiredMealsMatchPoints = requiredMeals >= servings ? 50 : 15;

      const rankingScore = Number((distancePoints + urgencyPoints + capacityMatchPoints + requiredMealsMatchPoints).toFixed(1));

      return {
        _id: ngo._id,
        ngoName: ngo.ngoName,
        location: ngo.location,
        capacity: currentCapacity,
        requiredMeals,
        urgencyScore,
        contact: ngo.contact,
        distance, // in km
        rankingScore
      };
    });

    // 3. Sort by rankingScore descending (best match first)
    matchedNgos.sort((a, b) => b.rankingScore - a.rankingScore);

    // 4. Return top 5 NGOs as JSON wrapped in success/data format
    const topFive = matchedNgos.slice(0, 5);

    console.log(`✅ Need Discovery Agent completed: Ranked ${topFive.length} NGOs.`);

    return {
      success: true,
      data: topFive
    };
  } catch (error) {
    console.error('❌ Need Discovery Agent Exception:', error);
    return {
      success: false,
      message: error.message || 'Failed to discover nearby NGO needs.'
    };
  }
}
