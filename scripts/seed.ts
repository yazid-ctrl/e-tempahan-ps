import { db } from '../src/lib/db'
import { hashPassword } from '../src/lib/auth'

async function main() {
  console.log('🌱 Seeding e-Tempahan PS-JTM database...')

  // Clean slate
  await db.auditLog.deleteMany()
  await db.notification.deleteMany()
  await db.bookingStatusHistory.deleteMany()
  await db.bookingEquipment.deleteMany()
  await db.booking.deleteMany()
  await db.blackoutDate.deleteMany()
  await db.equipment.deleteMany()
  await db.room.deleteMany()
  await db.profile.deleteMany()

  // ============================================================
  // Users (3 roles) — PRD §4
  // ============================================================
  const passwordHash = await hashPassword('JTM@pass2026')

  const admin = await db.profile.create({
    data: {
      email: 'admin@jtm.gov.my',
      password: passwordHash,
      fullName: 'Ahmad Faizal bin Rahman',
      phoneNo: '012-3456789',
      bahagian: 'Unit Teknologi Maklumat',
      role: 'administrator',
      lastLoginAt: new Date(),
    },
  })

  const supervisor = await db.profile.create({
    data: {
      email: 'supervisor@jtm.gov.my',
      password: passwordHash,
      fullName: 'Siti Aishah binti Abdullah',
      phoneNo: '013-9876543',
      bahagian: 'Pusat Sumber',
      role: 'supervisor',
      lastLoginAt: new Date(),
    },
  })

  const supervisor2 = await db.profile.create({
    data: {
      email: 'norliza@jtm.gov.my',
      password: passwordHash,
      fullName: 'Norliza binti Hassan',
      phoneNo: '016-1122334',
      bahagian: 'Pusat Sumber',
      role: 'supervisor',
    },
  })

  const users = await Promise.all([
    db.profile.create({
      data: {
        email: 'kumar@jtm.gov.my',
        password: passwordHash,
        fullName: 'Kumar a/l Raju',
        phoneNo: '017-5556677',
        bahagian: 'Bahagian Latihan Teknologikal',
        role: 'user',
      },
    }),
    db.profile.create({
      data: {
        email: 'mei@jtm.gov.my',
        password: passwordHash,
        fullName: 'Lim Mei Ling',
        phoneNo: '018-2233445',
        bahagian: 'Bahagian Penyelidikan',
        role: 'user',
      },
    }),
    db.profile.create({
      data: {
        email: 'abu@jtm.gov.my',
        password: passwordHash,
        fullName: 'Abu Bakar bin Osman',
        phoneNo: '019-7766554',
        bahagian: 'Bahagian Pembangunan Kemahiran',
        role: 'user',
      },
    }),
    db.profile.create({
      data: {
        email: 'devi@jtm.gov.my',
        password: passwordHash,
        fullName: 'Devi a/p Subramaniam',
        phoneNo: '011-1234567',
        bahagian: 'Bahagian Latihan Teknologikal',
        role: 'user',
      },
    }),
    db.profile.create({
      data: {
        email: 'rosli@jtm.gov.my',
        password: passwordHash,
        fullName: 'Rosli bin Che Hassan',
        phoneNo: '014-8889990',
        bahagian: 'Bahagian Perancangan',
        role: 'user',
      },
    }),
  ])

  console.log(`✓ Created ${3 + users.length} users (1 admin, 2 supervisors, ${users.length} users)`)
  console.log('  Demo login: admin@jtm.gov.my / JTM@pass2026')

  // ============================================================
  // Rooms — Pusat Sumber JTM
  // ============================================================
  const rooms = await Promise.all([
    db.room.create({
      data: {
        roomName: 'Bilik Kuliah PS-1',
        location: 'Aras 1, Pusat Sumber JTM',
        capacity: 40,
        isActive: true,
        description: 'Bilik kuliah utama dengan projektor HD dan sistem PA.',
      },
    }),
    db.room.create({
      data: {
        roomName: 'Bilik Kuliah PS-2',
        location: 'Aras 1, Pusat Sumber JTM',
        capacity: 30,
        isActive: true,
        description: 'Bilik kuliah serba guna untuk bengkel.',
      },
    }),
    db.room.create({
      data: {
        roomName: 'Bilik Seminar A',
        location: 'Aras 2, Pusat Sumber JTM',
        capacity: 80,
        isActive: true,
        description: 'Dewan seminar serbaguna dengan kapasiti besar.',
      },
    }),
    db.room.create({
      data: {
        roomName: 'Makmal Komputer MK-1',
        location: 'Aras 3, Pusat Sumber JTM',
        capacity: 25,
        isActive: true,
        description: 'Makmal komputer dengan 25 unit PC.',
      },
    }),
    db.room.create({
      data: {
        roomName: 'Bilik Mesyuarat BM-1',
        location: 'Aras G, Pusat Sumber JTM',
        capacity: 15,
        isActive: true,
        description: 'Bilik mesyuarat eksekutif.',
      },
    }),
    db.room.create({
      data: {
        roomName: 'Bilik Kuliah PS-3',
        location: 'Aras 1, Pusat Sumber JTM',
        capacity: 50,
        isActive: false,
        description: 'Bilik dalam penyelenggaraan.',
      },
    }),
  ])

  console.log(`✓ Created ${rooms.length} rooms`)

  // ============================================================
  // Equipment — PRD §10.3
  // ============================================================
  const equipment = await Promise.all([
    db.equipment.create({ data: { equipmentName: 'Projektor HD', quantityAvailable: 6 } }),
    db.equipment.create({ data: { equipmentName: 'Mikrofon Tanpa Wayar', quantityAvailable: 8 } }),
    db.equipment.create({ data: { equipmentName: 'Sistem PA', quantityAvailable: 4 } }),
    db.equipment.create({ data: { equipmentName: 'Papan Putih', quantityAvailable: 10 } }),
    db.equipment.create({ data: { equipmentName: 'Laptop', quantityAvailable: 5 } }),
    db.equipment.create({ data: { equipmentName: 'Capaian Internet (WiFi)', quantityAvailable: 99 } }),
    db.equipment.create({ data: { equipmentName: 'Kamera Dokumen', quantityAvailable: 3 } }),
    db.equipment.create({ data: { equipmentName: 'Pembesar Suara Mudah Alih', quantityAvailable: 4 } }),
  ])

  console.log(`✓ Created ${equipment.length} equipment items`)

  // ============================================================
  // Bookings — spread of statuses & times
  // ============================================================
  const now = new Date()
  const day = 24 * 3600 * 1000

  function at(daysOffset: number, hour: number, min = 0) {
    const d = new Date(now.getTime() + daysOffset * day)
    d.setHours(hour, min, 0, 0)
    return d
  }

  const bookingData = [
    {
      user: users[0], room: rooms[0],
      applicantName: users[0].fullName, phoneNo: users[0].phoneNo!, email: users[0].email,
      courseName: 'Kursus Asas Keselamatan Siber',
      startTime: at(1, 9), endTime: at(1, 12), participantCount: 35,
      status: 'approved', approvedBy: supervisor.id, remarks: 'Diluluskan',
      notes: 'Memerlukan projektor dan mikrofon.',
    },
    {
      user: users[1], room: rooms[2],
      applicantName: users[1].fullName, phoneNo: users[1].phoneNo!, email: users[1].email,
      courseName: 'Bengkel Analisis Data Penyelidikan',
      startTime: at(2, 14), endTime: at(2, 17), participantCount: 60,
      status: 'approved', approvedBy: supervisor.id, remarks: 'Diluluskan',
      notes: 'Peserta ramai, sila sediakan sistem PA.',
    },
    {
      user: users[2], room: rooms[1],
      applicantName: users[2].fullName, phoneNo: users[2].phoneNo!, email: users[2].email,
      courseName: 'Taklimat Pembangunan Kemahiran 2026',
      startTime: at(3, 10), endTime: at(3, 12), participantCount: 28,
      status: 'pending', notes: '',
    },
    {
      user: users[3], room: rooms[3],
      applicantName: users[3].fullName, phoneNo: users[3].phoneNo!, email: users[3].email,
      courseName: 'Latihan Pengaturcaraan Python',
      startTime: at(4, 9), endTime: at(4, 13), participantCount: 20,
      status: 'pending', notes: 'Setiap peserta memerlukan PC.',
    },
    {
      user: users[4], room: rooms[4],
      applicantName: users[4].fullName, phoneNo: users[4].phoneNo!, email: users[4].email,
      courseName: 'Mesyuarat Perancangan Strategik',
      startTime: at(5, 14), endTime: at(5, 16), participantCount: 12,
      status: 'under_review', notes: 'Mesyuarat tertutup.',
    },
    {
      user: users[0], room: rooms[0],
      applicantName: users[0].fullName, phoneNo: users[0].phoneNo!, email: users[0].email,
      courseName: 'Kursus Pengurusan Projek',
      startTime: at(-3, 9), endTime: at(-3, 12), participantCount: 32,
      status: 'completed', approvedBy: supervisor2.id, remarks: 'Diluluskan',
      notes: '',
    },
    {
      user: users[1], room: rooms[2],
      applicantName: users[1].fullName, phoneNo: users[1].phoneNo!, email: users[1].email,
      courseName: 'Forum Pembangunan Modal Insan',
      startTime: at(-7, 14), endTime: at(-7, 17), participantCount: 70,
      status: 'completed', approvedBy: supervisor.id, remarks: 'Diluluskan',
      notes: '',
    },
    {
      user: users[2], room: rooms[1],
      applicantName: users[2].fullName, phoneNo: users[2].phoneNo!, email: users[2].email,
      courseName: 'Bengkel Penulisan Laporan',
      startTime: at(-10, 9), endTime: at(-10, 11), participantCount: 25,
      status: 'rejected', approvedBy: supervisor.id, remarks: 'Bilik diperlukan untuk mesyuarat pengurusan pada tarikh tersebut.',
      notes: '',
    },
    {
      user: users[3], room: rooms[3],
      applicantName: users[3].fullName, phoneNo: users[3].phoneNo!, email: users[3].email,
      courseName: 'Latihan Microsoft Excel Lanjutan',
      startTime: at(-14, 10), endTime: at(-14, 13), participantCount: 22,
      status: 'cancelled', remarks: 'Dibatalkan oleh pemohon kerana bertukar jadual.',
      notes: '',
    },
    {
      user: users[4], room: rooms[0],
      applicantName: users[4].fullName, phoneNo: users[4].phoneNo!, email: users[4].email,
      courseName: 'Taklimat Transformasi Digital',
      startTime: at(7, 9), endTime: at(7, 11), participantCount: 38,
      status: 'pending', notes: 'Dihadiri wakil dari semua bahagian.',
    },
    {
      user: users[0], room: rooms[2],
      applicantName: users[0].fullName, phoneNo: users[0].phoneNo!, email: users[0].email,
      courseName: 'Seminar Kepimpinan',
      startTime: at(8, 14), endTime: at(8, 17), participantCount: 75,
      status: 'approved', approvedBy: supervisor.id, remarks: 'Diluluskan',
      notes: '',
    },
    {
      user: users[3], room: rooms[1],
      applicantName: users[3].fullName, phoneNo: users[3].phoneNo!, email: users[3].email,
      courseName: 'Kursus Kesedaran Cybersecurity',
      startTime: at(-1, 14), endTime: at(-1, 16), participantCount: 30,
      status: 'completed', approvedBy: supervisor2.id, remarks: 'Diluluskan',
      notes: '',
    },
  ]

  for (const b of bookingData) {
    const booking = await db.booking.create({
      data: {
        userId: b.user.id,
        roomId: b.room.id,
        applicantName: b.applicantName,
        phoneNo: b.phoneNo,
        email: b.email,
        courseName: b.courseName,
        startTime: b.startTime,
        endTime: b.endTime,
        participantCount: b.participantCount,
        status: b.status,
        approvedBy: b.approvedBy || null,
        remarks: b.remarks || null,
        notes: b.notes || null,
      },
    })

    // Add some equipment to bookings
    if (b.room.roomName.includes('Bilik Kuliah') || b.room.roomName.includes('Seminar')) {
      await db.bookingEquipment.createMany({
        data: [
          { bookingId: booking.id, equipmentId: equipment[0].id, quantity: 1 },
          { bookingId: booking.id, equipmentId: equipment[2].id, quantity: 1 },
        ],
      })
    }
    if (b.courseName.toLowerCase().includes('python') || b.courseName.toLowerCase().includes('excel')) {
      await db.bookingEquipment.createMany({
        data: [
          { bookingId: booking.id, equipmentId: equipment[5].id, quantity: 1 },
          { bookingId: booking.id, equipmentId: equipment[3].id, quantity: 1 },
        ],
      })
    }

    // Status history
    await db.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        oldStatus: null,
        newStatus: 'pending',
        changedBy: b.user.id,
        remarks: 'Tempahan dicipta',
      },
    })
    if (b.status !== 'pending') {
      await db.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          oldStatus: 'pending',
          newStatus: b.status,
          changedBy: b.approvedBy || b.user.id,
          remarks: b.remarks || 'Kemas kini status',
        },
      })
    }
  }

  console.log(`✓ Created ${bookingData.length} bookings with status history`)

  // ============================================================
  // Blackout dates — PRD §FR-6.3
  // ============================================================
  await db.blackoutDate.create({
    data: {
      roomId: rooms[5].id,
      startTime: at(0, 0),
      endTime: at(14, 23),
      reason: 'Penyelenggaraan penghawa dingin & sistem elektrik',
      createdBy: supervisor.id,
    },
  })

  console.log('✓ Created 1 blackout date')

  // ============================================================
  // Notifications — sample
  // ============================================================
  await db.notification.create({
    data: {
      recipientId: users[2].id,
      type: 'reminder',
      message: 'Peringatan: Tempahan anda "Taklimat Pembangunan Kemahiran 2026" akan berlangsung esok jam 10:00 pagi.',
      isRead: false,
      channel: 'in_app',
    },
  })
  await db.notification.create({
    data: {
      recipientId: users[3].id,
      type: 'approved',
      message: 'Tempahan "Latihan Pengaturcaraan Python" sedang menunggu kelulusan Supervisor.',
      isRead: false,
      channel: 'in_app',
    },
  })
  await db.notification.create({
    data: {
      recipientId: supervisor.id,
      type: 'new_booking',
      message: '2 permohonan tempahan baharu menunggu kelulusan anda.',
      isRead: false,
      channel: 'in_app',
    },
  })
  await db.notification.create({
    data: {
      recipientId: users[0].id,
      type: 'approved',
      message: 'Tempahan "Kursus Asas Keselamatan Siber" telah DILULUSKAN.',
      isRead: true,
      channel: 'both',
    },
  })
  await db.notification.create({
    data: {
      recipientId: users[2].id,
      type: 'rejected',
      message: 'Tempahan "Bengkel Penulisan Laporan" telah DITOLAK. Sebab: Bilik diperlukan untuk mesyuarat pengurusan.',
      isRead: false,
      channel: 'both',
    },
  })

  console.log('✓ Created sample notifications')

  // ============================================================
  // Audit logs — sample
  // ============================================================
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'SYSTEM_SEED',
      targetTable: 'system',
      metadata: JSON.stringify({ note: 'Database seeded with dummy data' }),
    },
  })
  await db.auditLog.create({
    data: {
      actorId: supervisor.id,
      action: 'APPROVED_BOOKING',
      targetTable: 'bookings',
      metadata: JSON.stringify({ note: 'Seed: approved Kursus Asas Keselamatan Siber' }),
    },
  })

  console.log('✓ Created sample audit logs')
  console.log('\n🎉 Seeding complete!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Demo accounts (password: JTM@pass2026):')
  console.log('  Administrator : admin@jtm.gov.my')
  console.log('  Supervisor    : supervisor@jtm.gov.my')
  console.log('  User          : kumar@jtm.gov.my')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
