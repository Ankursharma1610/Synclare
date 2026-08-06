import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Ride {
  id: string;
  status: string;
  rideType: string;
  pickupAddress: string;
  dropAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropLat: number;
  dropLng: number;
  distance: number;
  duration: number;
  totalFare: number;
  isBusiness: boolean;
  passenger?: any;
  driver?: any;
}

interface RideContextType {
  activeRide: Ride | null;
  setActiveRide: (ride: Ride | null) => void;
  isBooking: boolean;
  setIsBooking: (v: boolean) => void;
}

const RideContext = createContext<RideContextType>({} as RideContextType);

export function RideProvider({ children }: { children: ReactNode }) {
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  return (
    <RideContext.Provider value={{ activeRide, setActiveRide, isBooking, setIsBooking }}>
      {children}
    </RideContext.Provider>
  );
}

export const useRide = () => useContext(RideContext);
