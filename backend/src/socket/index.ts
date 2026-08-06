import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { getZoneForCoordinates, haversineDistance } from '../config/gurugram.js';

export function setupSocket(httpServer: HTTPServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  // Connected drivers: userId -> { socketId, lat?, lng?, zone? }
  const onlineDrivers = new Map<string, { socketId: string; lat?: number; lng?: number; zone?: string }>();
  // Connected passengers: userId -> socketId
  const onlinePassengers = new Map<string, string>();
  // Active rides: rideId -> { driverId, passengerId }
  const activeRides = new Map<string, { driverId: string; passengerId: string }>();

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // User identifies themselves
    socket.on('identify', ({ userId, role }: { userId: string; role: string }) => {
      if (role === 'driver') {
        onlineDrivers.set(userId, { socketId: socket.id });
        console.log(`[Socket] Driver online: ${userId}`);
      } else {
        onlinePassengers.set(userId, socket.id);
        console.log(`[Socket] Passenger online: ${userId}`);
      }
    });

    // Driver location update — track zone
    socket.on('driver:location', ({ userId, lat, lng, rideId }: { userId: string; lat: number; lng: number; rideId?: string }) => {
      // Update driver's tracked location and zone
      const driverInfo = onlineDrivers.get(userId);
      if (driverInfo) {
        const zone = getZoneForCoordinates(lat, lng);
        onlineDrivers.set(userId, {
          ...driverInfo,
          lat, lng,
          zone: zone?.slug || undefined,
        });
      }

      if (rideId) {
        const ride = activeRides.get(rideId);
        if (ride) {
          const passengerSocket = onlinePassengers.get(ride.passengerId);
          if (passengerSocket) {
            io.to(passengerSocket).emit('ride:driver-location', { lat, lng, rideId });
          }
        }
      }
    });

    // New ride request — notify ZONE-FILTERED nearby drivers
    socket.on('ride:new', ({ rideId, passengerId, pickupLat, pickupLng, rideType, fare }: any) => {
      activeRides.set(rideId, { driverId: '', passengerId });

      // Determine pickup zone
      const pickupZone = getZoneForCoordinates(pickupLat, pickupLng);
      const pickupZoneSlug = pickupZone?.slug;

      // Phase 1: Send to same-zone drivers within 5 km
      let notifiedDrivers = 0;
      onlineDrivers.forEach((driverInfo, driverId) => {
        if (driverInfo.lat && driverInfo.lng) {
          const dist = haversineDistance(driverInfo.lat, driverInfo.lng, pickupLat, pickupLng);
          const sameZone = driverInfo.zone === pickupZoneSlug;

          // Same zone + within 5 km: immediate notification
          if (sameZone && dist <= 5) {
            io.to(driverInfo.socketId).emit('ride:request', {
              rideId, pickupLat, pickupLng, rideType, fare,
              pickupDistance: Math.round(dist * 10) / 10,
              sameZone: true,
              zoneName: pickupZone?.name,
            });
            notifiedDrivers++;
          }
        }
      });

      // Phase 2: If no same-zone drivers, expand to 7 km in adjacent zones
      if (notifiedDrivers === 0) {
        onlineDrivers.forEach((driverInfo, driverId) => {
          if (driverInfo.lat && driverInfo.lng) {
            const dist = haversineDistance(driverInfo.lat, driverInfo.lng, pickupLat, pickupLng);
            if (dist <= 7) {
              io.to(driverInfo.socketId).emit('ride:request', {
                rideId, pickupLat, pickupLng, rideType, fare,
                pickupDistance: Math.round(dist * 10) / 10,
                sameZone: false,
                zoneName: pickupZone?.name,
              });
            }
          } else {
            // No location tracked, broadcast anyway
            io.to(driverInfo.socketId).emit('ride:request', {
              rideId, pickupLat, pickupLng, rideType, fare,
              sameZone: false,
              zoneName: pickupZone?.name,
            });
          }
        });
      }
    });

    // Driver accepts ride
    socket.on('ride:accept', ({ rideId, driverId }: { rideId: string; driverId: string }) => {
      const ride = activeRides.get(rideId);
      if (ride) {
        ride.driverId = driverId;
        const passengerSocket = onlinePassengers.get(ride.passengerId);
        if (passengerSocket) {
          io.to(passengerSocket).emit('ride:accepted', { rideId, driverId });
        }
      }
    });

    // Ride status update
    socket.on('ride:status', ({ rideId, status }: { rideId: string; status: string }) => {
      const ride = activeRides.get(rideId);
      if (ride) {
        const passengerSocket = onlinePassengers.get(ride.passengerId);
        const driverSocket = onlineDrivers.get(ride.driverId);
        if (passengerSocket) io.to(passengerSocket).emit('ride:status-update', { rideId, status });
        if (driverSocket) io.to(driverSocket.socketId).emit('ride:status-update', { rideId, status });

        if (status === 'completed' || status === 'cancelled') {
          activeRides.delete(rideId);
        }
      }
    });

    // Chat message
    socket.on('chat:message', ({ rideId, senderId, message }: { rideId: string; senderId: string; message: string }) => {
      const ride = activeRides.get(rideId);
      if (ride) {
        const targetId = senderId === ride.driverId ? ride.passengerId : ride.driverId;
        const targetSocket = senderId === ride.driverId
          ? onlinePassengers.get(targetId)
          : onlineDrivers.get(targetId)?.socketId;
        if (targetSocket) {
          io.to(targetSocket).emit('chat:message', { rideId, senderId, message, timestamp: new Date() });
        }
      }
    });

    socket.on('disconnect', () => {
      // Remove from maps
      onlineDrivers.forEach((info, uid) => { if (info.socketId === socket.id) onlineDrivers.delete(uid); });
      onlinePassengers.forEach((sid, uid) => { if (sid === socket.id) onlinePassengers.delete(uid); });
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });

  return io;
}
