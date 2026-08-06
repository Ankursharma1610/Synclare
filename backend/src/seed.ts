import prisma from './config/db.js';

async function seed() {
  console.log('🌱 Seeding Synclare Gurugram database...');

  // Clear existing data
  await prisma.location.deleteMany();
  await prisma.corporateRide.deleteMany();
  await prisma.corporateUser.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.ride.deleteMany();
  await prisma.otpCode.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  // ==========================================
  // USERS — Gurugram-based
  // ==========================================

  const passenger1 = await prisma.user.create({
    data: {
      phone: '9876543210',
      name: 'Priya Sharma',
      email: 'priya@gmail.com',
      role: 'passenger',
      activeRole: 'passenger',
      accountType: 'commoner',
    },
  });

  const passenger2 = await prisma.user.create({
    data: {
      phone: '9876543214',
      name: 'Arjun Mehra',
      email: 'arjun.mehra@gmail.com',
      role: 'passenger',
      activeRole: 'passenger',
      accountType: 'commoner',
    },
  });

  const driver1 = await prisma.user.create({
    data: {
      phone: '9876543211',
      name: 'Rajesh Kumar',
      email: 'rajesh.driver@gmail.com',
      role: 'both',
      activeRole: 'driver',
      accountType: 'commoner',
    },
  });

  const driver2 = await prisma.user.create({
    data: {
      phone: '9876543212',
      name: 'Suresh Yadav',
      email: 'suresh.yadav@gmail.com',
      role: 'both',
      activeRole: 'driver',
      accountType: 'commoner',
    },
  });

  const driver3 = await prisma.user.create({
    data: {
      phone: '9876543215',
      name: 'Vikram Singh',
      email: 'vikram.driver@gmail.com',
      role: 'both',
      activeRole: 'driver',
      accountType: 'commoner',
    },
  });

  // Corporate users
  const corpUser1 = await prisma.user.create({
    data: {
      phone: '9876543213',
      name: 'Sneha Patel',
      email: 'sneha.patel@google.com',
      role: 'passenger',
      activeRole: 'passenger',
      accountType: 'corporate',
    },
  });

  const corpUser2 = await prisma.user.create({
    data: {
      phone: '9876543216',
      name: 'Amit Gupta',
      email: 'amit.gupta@zomato.com',
      role: 'passenger',
      activeRole: 'passenger',
      accountType: 'corporate',
    },
  });

  // ==========================================
  // DRIVERS — Gurugram locations with HR plates
  // ==========================================

  await prisma.driver.create({
    data: {
      userId: driver1.id,
      vehicleType: 'cab',
      vehicleMake: 'Maruti',
      vehicleModel: 'Swift Dzire',
      vehicleNumber: 'HR 26 CK 1234',
      vehicleColor: 'White',
      licenseNumber: 'HR2620210012345',
      isOnline: true,
      isApproved: true,
      rating: 4.8,
      totalRides: 312,
      totalEarnings: 78400,
      // Positioned in Cyber City
      currentLat: 28.4945,
      currentLng: 77.0886,
    },
  });

  await prisma.driver.create({
    data: {
      userId: driver2.id,
      vehicleType: 'auto',
      vehicleMake: 'Bajaj',
      vehicleModel: 'RE Compact',
      vehicleNumber: 'HR 26 DA 5678',
      vehicleColor: 'Green/Yellow',
      licenseNumber: 'HR2620200056789',
      isOnline: true,
      isApproved: true,
      rating: 4.5,
      totalRides: 489,
      totalEarnings: 52100,
      // Positioned near MG Road
      currentLat: 28.4799,
      currentLng: 77.0830,
    },
  });

  await prisma.driver.create({
    data: {
      userId: driver3.id,
      vehicleType: 'cab',
      vehicleMake: 'Hyundai',
      vehicleModel: 'Grand i10 NIOS',
      vehicleNumber: 'HR 26 BR 9012',
      vehicleColor: 'Silver',
      licenseNumber: 'HR2620220090123',
      isOnline: true,
      isApproved: true,
      rating: 4.7,
      totalRides: 156,
      totalEarnings: 38600,
      // Positioned near Sikanderpur Metro
      currentLat: 28.4818,
      currentLng: 77.0867,
    },
  });

  // ==========================================
  // COMPANIES — Gurugram tech companies
  // ==========================================

  const google = await prisma.company.create({
    data: {
      name: 'Google India',
      domain: 'google.com',
      billingEmail: 'billing-india@google.com',
      maxRideLimit: 60,
      maxDistance: 40,
      timeRestrict: '07:00-23:00',
    },
  });

  const zomato = await prisma.company.create({
    data: {
      name: 'Zomato',
      domain: 'zomato.com',
      billingEmail: 'accounts@zomato.com',
      maxRideLimit: 40,
      maxDistance: 25,
      timeRestrict: '08:00-22:00',
    },
  });

  await prisma.company.create({
    data: {
      name: 'Paytm',
      domain: 'paytm.com',
      billingEmail: 'billing@paytm.com',
      maxRideLimit: 50,
      maxDistance: 30,
    },
  });

  await prisma.company.create({
    data: {
      name: 'Microsoft India',
      domain: 'microsoft.com',
      billingEmail: 'billing-india@microsoft.com',
      maxRideLimit: 80,
      maxDistance: 50,
    },
  });

  // ==========================================
  // CORPORATE USERS
  // ==========================================

  await prisma.corporateUser.create({
    data: {
      userId: corpUser1.id,
      companyId: google.id,
      employeeId: 'GOO-2847',
      workEmail: 'sneha.patel@google.com',
      verified: true,
    },
  });

  await prisma.corporateUser.create({
    data: {
      userId: corpUser2.id,
      companyId: zomato.id,
      employeeId: 'ZOM-1042',
      workEmail: 'amit.gupta@zomato.com',
      verified: true,
    },
  });

  // ==========================================
  // SAMPLE RIDES — Gurugram routes
  // ==========================================

  const rides = [
    // Cyber City → HUDA City Centre Metro
    {
      passengerId: corpUser1.id, driverId: driver1.id, status: 'completed',
      rideType: 'cab',
      pickupAddress: 'DLF Cyber Hub, Cyber City',
      dropAddress: 'HUDA City Centre Metro, Gate 1',
      pickupLat: 28.4943, pickupLng: 77.0886,
      dropLat: 28.4594, dropLng: 77.0725,
      distance: 4.5, duration: 18,
      baseFare: 165, surgeFactor: 1.8, totalFare: 297, isBusiness: true,
      startedAt: new Date('2026-04-08T18:30:00'), completedAt: new Date('2026-04-08T18:48:00'),
    },
    // Sector 56 → Cyber City (morning commute)
    {
      passengerId: passenger1.id, driverId: driver1.id, status: 'completed',
      rideType: 'cab',
      pickupAddress: 'Sector 56, Huda Market',
      dropAddress: 'DLF Building 8, Cyber City',
      pickupLat: 28.4350, pickupLng: 77.0920,
      dropLat: 28.4953, dropLng: 77.0873,
      distance: 7.2, duration: 28,
      baseFare: 228, surgeFactor: 1.5, totalFare: 342,
      startedAt: new Date('2026-04-08T09:05:00'), completedAt: new Date('2026-04-08T09:33:00'),
    },
    // MG Road → Golf Course Road (auto ride)
    {
      passengerId: passenger2.id, driverId: driver2.id, status: 'completed',
      rideType: 'auto',
      pickupAddress: 'MGF Metropolitan, MG Road',
      dropAddress: 'South City 1, Golf Course Road',
      pickupLat: 28.4791, pickupLng: 77.0828,
      dropLat: 28.4480, dropLng: 77.0899,
      distance: 3.8, duration: 15,
      baseFare: 92, totalFare: 92,
      startedAt: new Date('2026-04-07T14:20:00'), completedAt: new Date('2026-04-07T14:35:00'),
    },
    // Sikanderpur Metro → Udyog Vihar Phase 4
    {
      passengerId: passenger1.id, driverId: driver3.id, status: 'completed',
      rideType: 'cab',
      pickupAddress: 'Sikanderpur Metro, Gate 1',
      dropAddress: 'Udyog Vihar Phase 4',
      pickupLat: 28.4818, pickupLng: 77.0867,
      dropLat: 28.4950, dropLng: 77.0780,
      distance: 1.8, duration: 8,
      baseFare: 87, totalFare: 87,
      startedAt: new Date('2026-04-07T09:15:00'), completedAt: new Date('2026-04-07T09:23:00'),
    },
    // Sector 49 → Ambience Mall (weekend)
    {
      passengerId: passenger2.id, driverId: driver1.id, status: 'completed',
      rideType: 'cab',
      pickupAddress: 'Sector 49 Chowk, Sohna Road',
      dropAddress: 'Ambience Mall, NH-8',
      pickupLat: 28.4130, pickupLng: 77.0550,
      dropLat: 28.5046, dropLng: 77.0966,
      distance: 11.5, duration: 35,
      baseFare: 285, totalFare: 285,
      startedAt: new Date('2026-04-06T16:00:00'), completedAt: new Date('2026-04-06T16:35:00'),
    },
    // Zomato HQ → DLF Galleria (corp ride)
    {
      passengerId: corpUser2.id, driverId: driver3.id, status: 'completed',
      rideType: 'cab',
      pickupAddress: 'Infinity Tower, Zomato HQ, Cyber City',
      dropAddress: 'DLF Galleria Market, Phase 4',
      pickupLat: 28.4935, pickupLng: 77.0865,
      dropLat: 28.4680, dropLng: 77.0900,
      distance: 3.0, duration: 12,
      baseFare: 105, totalFare: 105, isBusiness: true,
      startedAt: new Date('2026-04-05T13:15:00'), completedAt: new Date('2026-04-05T13:27:00'),
    },
    // Palam Vihar → Sector 14 (auto)
    {
      passengerId: passenger1.id, driverId: driver2.id, status: 'completed',
      rideType: 'auto',
      pickupAddress: 'Palam Vihar Main Market',
      dropAddress: 'Sector 14, Gurugram',
      pickupLat: 28.4880, pickupLng: 77.0200,
      dropLat: 28.4635, dropLng: 77.0253,
      distance: 2.9, duration: 12,
      baseFare: 78, totalFare: 78,
      startedAt: new Date('2026-04-04T11:30:00'), completedAt: new Date('2026-04-04T11:42:00'),
    },
  ];

  for (const rideData of rides) {
    const ride = await prisma.ride.create({ data: rideData });
    await prisma.payment.create({
      data: {
        rideId: ride.id, userId: rideData.passengerId,
        amount: rideData.totalFare, method: rideData.isBusiness ? 'corporate' : 'upi',
        status: 'completed',
        txnId: `TXN_GGN_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      },
    });
    if (rideData.isBusiness) {
      const companyId = rideData.passengerId === corpUser1.id ? google.id : zomato.id;
      await prisma.corporateRide.create({
        data: { rideId: ride.id, companyId },
      });
    }
  }

  console.log('✅ Gurugram seed complete!');
  console.log(`   ──────────────────────────────`);
  console.log(`   📍 City: Gurugram, Haryana`);
  console.log(`   👤 Users: 7 (2 passengers, 3 drivers, 2 corporate)`);
  console.log(`   🚗 Drivers: 3 (all online & approved)`);
  console.log(`       - Rajesh (Cyber City, Dzire)`);
  console.log(`       - Suresh (MG Road, Auto)`);
  console.log(`       - Vikram (Sikanderpur, i10 NIOS)`);
  console.log(`   🚕 Rides: ${rides.length} completed`);
  console.log(`   🏢 Companies: Google India, Zomato, Paytm, Microsoft`);
  console.log(`   ──────────────────────────────`);
  console.log(`   🔐 Demo login: Phone 9876543210 | OTP 123456`);
  console.log(`   💼 Corp login: Phone 9876543213 | OTP 123456`);
  console.log(`   🚗 Driver login: Phone 9876543211 | OTP 123456`);
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
