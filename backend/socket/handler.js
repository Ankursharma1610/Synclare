const userSockets = new Map();
const driverLocations = new Map();
const activeRides = new Map();

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    socket.on('authenticate', (data) => {
      const { userId, role } = data;
      socket.userId = userId;
      socket.role = role;
      
      userSockets.set(userId, socket.id);
      socket.join(`user_${userId}`);
      
      if (role === 'driver') {
        socket.join('drivers');
      }
      
      console.log(`👤 User ${userId} authenticated as ${role}`);
    });

    socket.on('update_location', (data) => {
      const { lat, lng, userId } = data;
      
      if (socket.role === 'driver') {
        driverLocations.set(userId, {
          lat,
          lng,
          timestamp: Date.now(),
          socketId: socket.id
        });
        
        socket.broadcast.emit('driver_location_update', {
          driverId: userId,
          lat,
          lng
        });
      }
      
      const activeRide = Array.from(activeRides.values()).find(
        ride => ride.driverId === userId || ride.passengerId === userId
      );
      
      if (activeRide) {
        io.to(`user_${activeRide.passengerId}`)
          .to(`user_${activeRide.driverId}`)
          .emit('location_update', {
            userId,
            lat,
            lng,
            rideId: activeRide.rideId
          });
      }
    });

    socket.on('join_ride', (data) => {
      const { rideId, role } = data;
      socket.rideId = rideId;
      socket.rideRole = role;
      
      if (!activeRides.has(rideId)) {
        activeRides.set(rideId, { rideId });
      }
      
      const ride = activeRides.get(rideId);
      if (role === 'driver') {
        ride.driverId = socket.userId;
      } else {
        ride.passengerId = socket.userId;
      }
      
      socket.join(`ride_${rideId}`);
      console.log(`${role} joined ride ${rideId}`);
    });

    socket.on('driver_arrived', (data) => {
      const { rideId } = data;
      const ride = activeRides.get(rideId);
      
      if (ride) {
        io.to(`user_${ride.passengerId}`).emit('driver_arrived', {
          rideId,
          message: 'Your driver has arrived at the pickup location'
        });
      }
    });

    socket.on('chat_message', (data) => {
      const { rideId, message, senderId } = data;
      const ride = activeRides.get(rideId);
      
      if (ride) {
        io.to(`ride_${rideId}`).emit('chat_message', {
          rideId,
          senderId,
          message,
          timestamp: new Date().toISOString()
        });
      }
    });

    socket.on('call_request', (data) => {
      const { rideId, callerId, callerRole } = data;
      const ride = activeRides.get(rideId);
      
      if (ride) {
        const targetId = callerRole === 'driver' ? ride.passengerId : ride.driverId;
        io.to(`user_${targetId}`).emit('incoming_call', {
          rideId,
          callerId,
          callerRole
        });
      }
    });

    socket.on('ride_cancelled', (data) => {
      const { rideId, cancelledBy, reason } = data;
      const ride = activeRides.get(rideId);
      
      if (ride) {
        io.to(`ride_${rideId}`).emit('ride_cancelled', {
          rideId,
          cancelledBy,
          reason
        });
        
        activeRides.delete(rideId);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
      
      if (socket.userId) {
        userSockets.delete(socket.userId);
        
        if (socket.role === 'driver') {
          driverLocations.delete(socket.userId);
        }
      }
      
      if (socket.rideId && activeRides.has(socket.rideId)) {
        const ride = activeRides.get(socket.rideId);
        if (socket.rideRole === 'driver' && ride.driverId === socket.userId) {
          io.to(`ride_${socket.rideId}`).emit('driver_disconnected', {
            rideId: socket.rideId,
            message: 'Driver has disconnected'
          });
        }
      }
    });
  });

  global.io = io;
  global.userSockets = userSockets;
  global.driverLocations = driverLocations;
  global.activeRides = activeRides;
};
