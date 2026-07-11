import express from 'express';
import FoodDonationModel from '../models/FoodDonation.js';
import UserModel from '../models/User.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/delivery/tasks
// Fetch all active delivery assignments (MVP Version)
router.get('/tasks', authMiddleware, async (req, res) => {
  try {
    const tasks = await FoodDonationModel.find({ 
      status: { $in: ['ACCEPTED', 'ALLOCATED', 'IN_TRANSIT', 'DELIVERED', 'MARKETPLACE'] }
    }).sort({ createdAt: -1 });

    const enrichedTasks = await Promise.all(
      tasks.map(async (donation) => {
        let donorName = 'Anonymous Donor';
        if (donation.donorId) {
          const donorUser = await UserModel.findById(donation.donorId);
          if (donorUser) {
            donorName = donorUser.name || donorUser.username || 'Anonymous Donor';
          }
        }
        
        let ngoName = donation.acceptedNgo || 'Community Member';

        const agent = donation.deliveryAgent || {
          name: "Agent Kumar",
          phone: "9876543210",
          status: "Assigned",
          eta: "25 minutes",
          currentLocation: "Hyderabad",
          location: { lat: 17.385, lng: 78.486 }
        };

        return {
          _id: donation._id,
          foodName: donation.foodName,
          donorName,
          ngoName,
          status: donation.status,
          agentStatus: agent.status,
          eta: agent.eta,
          currentLocation: agent.currentLocation,
          deliveryAgent: agent
        };
      })
    );

    res.status(200).json(enrichedTasks);
  } catch (error) {
    console.error('Fetch delivery tasks MVP error:', error);
    res.status(500).json({ message: 'Failed to retrieve delivery tasks' });
  }
});

// GET /api/delivery/:orderId
// Tracking MVP Endpoint
router.get('/:orderId', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Prevent catching /tasks or other subroutes if orderId is string
    if (orderId === 'tasks' || orderId === 'status' || orderId === 'location') {
        return res.status(404).json({ message: 'Invalid route' });
    }

    const donation = await FoodDonationModel.findById(orderId);

    if (!donation) {
      return res.status(404).json({ message: 'Donation/Order not found' });
    }

    const agent = donation.deliveryAgent || {
        name: "Agent Kumar",
        phone: "9876543210",
        status: "Assigned",
        eta: "25 minutes",
        currentLocation: "Hyderabad",
        location: {
            lat: 17.385,
            lng: 78.486
        }
    };

    res.status(200).json({
      agentName: agent.name,
      phone: agent.phone,
      status: agent.status,
      eta: agent.eta,
      currentLocation: agent.currentLocation,
      location: agent.location,
      deliverySummary: donation.deliverySummary || 'Delivery has been assigned successfully. Estimated arrival in 25 minutes.'
    });

  } catch (error) {
    console.error('Delivery tracking MVP error:', error);
    // Never crash, return dummy
    res.status(200).json({
        agentName: "Agent Kumar",
        phone: "9876543210",
        status: "Assigned",
        eta: "25 minutes",
        currentLocation: "Hyderabad",
        location: { lat: 17.385, lng: 78.486 },
        deliverySummary: "Delivery has been assigned successfully. Estimated arrival in 25 minutes."
    });
  }
});

// PUT /api/delivery/status
// Update MVP delivery state 
router.put('/status', authMiddleware, async (req, res) => {
  const { donationId, status } = req.body;

  if (!donationId || !status) {
    return res.status(400).json({ message: 'Donation ID and status are required' });
  }

  try {
    const donation = await FoodDonationModel.findById(donationId);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    // Ensure dummy agent exists if it wasn't populated earlier
    if (!donation.deliveryAgent) {
        donation.deliveryAgent = {
            name: "Agent Kumar",
            phone: "9876543210",
            status: status,
            eta: "25 minutes",
            currentLocation: "Hyderabad",
            location: { lat: 17.385, lng: 78.486 }
        };
    } else {
        donation.deliveryAgent.status = status;
    }

    // Also update main donation status for consistency
    if (status === 'Delivered' || status === 'DELIVERED') {
        donation.status = 'DELIVERED';
    } else if (status === 'On The Way' || status === 'IN_TRANSIT' || status === 'Picked Up') {
        donation.status = 'IN_TRANSIT';
    }

    await donation.save();

    res.status(200).json({
      message: `Delivery status updated to ${status} successfully`,
      donation
    });
  } catch (error) {
    console.error('Update delivery status error:', error);
    res.status(500).json({ message: 'Failed to update delivery status' });
  }
});

export default router;
