import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  OperationType,
  auth,
  clampStr,
  db,
  handleFirestoreError,
  sanitizeId,
  sanitizeStringArray,
  storage,
} from '../lib/firebase';
import {
  Booking,
  BookingStatus,
  Conversation,
  Destination,
  Experience,
  Favorite,
  FavoriteItemType,
  Homestay,
  HostProfile,
  Message,
  NotificationItem,
  ReportItem,
  ReportStatus,
  ReportTargetType,
  Review,
  Room,
  UserPublic,
  VerificationStatus,
} from '../types';
import { DEMO_DESTINATIONS, DEMO_EXPERIENCES, DEMO_HOMESTAYS } from '../data/sampleCatalog';

// ---------------------------------------------------------------------------
// Homestays
// ---------------------------------------------------------------------------
export async function fetchPublishedHomestays(): Promise<Homestay[]> {
  const path = 'homestays';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Homestay);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchHostHomestays(hostId: string): Promise<Homestay[]> {
  const path = 'homestays';
  try {
    const q = query(collection(db, path), where('hostId', '==', hostId), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Homestay);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchHomestayById(id: string): Promise<Homestay | null> {
  const path = `homestays/${id}`;
  try {
    const snap = await getDoc(doc(db, 'homestays', id));
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as Homestay) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveHomestay(
  input: Omit<Homestay, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const basePayload = {
    hostId: input.hostId || uid,
    homestayName: clampStr(input.homestayName, 120),
    hostFamilyName: clampStr(input.hostFamilyName, 100),
    village: clampStr(input.village, 80),
    district: clampStr(input.district, 80),
    state: input.state,
    regionSlug: clampStr(input.regionSlug || input.village.toLowerCase().replace(/\s+/g, '-'), 80),
    category: input.category,
    description: clampStr(input.description, 2500),
    images: sanitizeStringArray(input.images, 12, 500),
    roomImages: sanitizeStringArray(input.roomImages || [], 12, 500),
    totalRooms: Math.max(1, Math.min(30, Number(input.totalRooms) || 1)),
    maxGuests: Math.max(1, Math.min(40, Number(input.maxGuests) || 2)),
    roomType: clampStr(input.roomType, 80),
    pricePerNight: Math.max(200, Math.min(100000, Number(input.pricePerNight) || 1500)),
    facilities: sanitizeStringArray(input.facilities || [], 20, 80),
    traditionalFoodAvailable: Boolean(input.traditionalFoodAvailable),
    mealPlanType: input.mealPlanType,
    confirmedDishes: sanitizeStringArray(input.confirmedDishes || [], 15, 80),
    heatingInfo: clampStr(input.heatingInfo, 250),
    bathroomInfo: clampStr(input.bathroomInfo, 250),
    internetInfo: clampStr(input.internetInfo, 200),
    parkingInfo: clampStr(input.parkingInfo, 200),
    nearbyAttractions: sanitizeStringArray(input.nearbyAttractions || [], 15, 120),
    accessibilityInfo: clampStr(input.accessibilityInfo, 300),
    houseRules: sanitizeStringArray(input.houseRules || [], 15, 200),
    checkInTime: clampStr(input.checkInTime || '12:00 PM', 40),
    checkOutTime: clampStr(input.checkOutTime || '10:30 AM', 40),
    availableFrom: clampStr(input.availableFrom || '2026-01-01', 20),
    availableTo: clampStr(input.availableTo || '2027-12-31', 20),
    status: input.status,
    isDemo: Boolean(input.isDemo),
  };

  if (existingId) {
    const path = `homestays/${existingId}`;
    try {
      await updateDoc(doc(db, 'homestays', existingId), {
        ...basePayload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  } else {
    const path = 'homestays';
    try {
      const refDoc = await addDoc(collection(db, path), {
        ...basePayload,
        ratingAvg: 0,
        reviewCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return refDoc.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

export async function deleteHomestay(homestayId: string): Promise<void> {
  const path = `homestays/${homestayId}`;
  try {
    await deleteDoc(doc(db, 'homestays', homestayId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------
export async function fetchRoomsByHomestay(homestayId: string): Promise<Room[]> {
  const path = 'rooms';
  try {
    const q = query(
      collection(db, path),
      where('homestayId', '==', homestayId),
      where('isAvailable', '==', true),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Room);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchHostRooms(hostId: string): Promise<Room[]> {
  const path = 'rooms';
  try {
    const q = query(collection(db, path), where('hostId', '==', hostId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Room);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveRoom(
  input: Omit<Room, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const payload = {
    homestayId: sanitizeId(input.homestayId),
    hostId: sanitizeId(input.hostId),
    roomName: clampStr(input.roomName, 100),
    roomType: clampStr(input.roomType, 80),
    maxGuests: Math.max(1, Math.min(20, Number(input.maxGuests) || 2)),
    pricePerNight: Math.max(200, Math.min(100000, Number(input.pricePerNight) || 1500)),
    bedConfiguration: clampStr(input.bedConfiguration, 120),
    heatingType: clampStr(input.heatingType, 120),
    bathroomType: clampStr(input.bathroomType, 120),
    isAvailable: Boolean(input.isAvailable),
  };

  if (existingId) {
    const { homestayId: _h, hostId: _host, ...updateFields } = payload;
    try {
      await updateDoc(doc(db, 'rooms', existingId), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${existingId}`);
    }
  } else {
    try {
      const refDoc = await addDoc(collection(db, 'rooms'), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return refDoc.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'rooms');
    }
  }
}

export async function deleteRoom(roomId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `rooms/${roomId}`);
  }
}

// ---------------------------------------------------------------------------
// Experiences
// ---------------------------------------------------------------------------
export async function fetchActiveExperiences(): Promise<Experience[]> {
  const path = 'experiences';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Experience);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchHostExperiences(hostId: string): Promise<Experience[]> {
  const path = 'experiences';
  try {
    const q = query(collection(db, path), where('hostId', '==', hostId), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Experience);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveExperience(
  input: Omit<Experience, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const payload = {
    hostId: input.hostId || uid,
    homestayId: input.homestayId ? sanitizeId(input.homestayId) : '',
    title: clampStr(input.title, 120),
    category: input.category,
    village: clampStr(input.village, 80),
    state: input.state,
    hostFamilyName: clampStr(input.hostFamilyName, 100),
    description: clampStr(input.description, 1500),
    imageUrl: clampStr(input.imageUrl, 500),
    duration: clampStr(input.duration, 60),
    pricePerPerson: Math.max(0, Math.min(50000, Number(input.pricePerPerson) || 0)),
    maxParticipants: Math.max(1, Math.min(30, Number(input.maxParticipants) || 4)),
    availabilityNote: clampStr(input.availabilityNote, 200),
    safetyInfo: clampStr(input.safetyInfo, 500),
    voluntaryConsentConfirmed: true,
    isActive: Boolean(input.isActive),
    isDemo: Boolean(input.isDemo),
  };

  if (existingId) {
    const { hostId: _h, isDemo: _d, ...updateFields } = payload;
    try {
      await updateDoc(doc(db, 'experiences', existingId), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `experiences/${existingId}`);
    }
  } else {
    try {
      const refDoc = await addDoc(collection(db, 'experiences'), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return refDoc.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'experiences');
    }
  }
}

export async function deleteExperience(experienceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'experiences', experienceId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `experiences/${experienceId}`);
  }
}

// ---------------------------------------------------------------------------
// Destinations
// ---------------------------------------------------------------------------
export async function fetchDestinations(): Promise<Destination[]> {
  const path = 'destinations';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Destination);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveDestinationAdmin(dest: Destination): Promise<void> {
  const slug = dest.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 80);
  const path = `destinations/${slug}`;
  try {
    await setDoc(doc(db, 'destinations', slug), {
      slug,
      name: clampStr(dest.name, 100),
      state: dest.state,
      region: clampStr(dest.region, 80),
      altitude: clampStr(dest.altitude, 40),
      introduction: clampStr(dest.introduction, 1800),
      localCulture: clampStr(dest.localCulture, 1200),
      bestTimeToVisit: clampStr(dest.bestTimeToVisit, 200),
      nearbyAttractions: sanitizeStringArray(dest.nearbyAttractions || [], 15, 120),
      localCuisine: sanitizeStringArray(dest.localCuisine || [], 15, 80),
      travelInfo: clampStr(dest.travelInfo, 800),
      responsibleTourism: clampStr(dest.responsibleTourism, 800),
      imageUrl: clampStr(dest.imageUrl, 500),
      isPublished: Boolean(dest.isPublished),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Bookings & Availability Conflict Checks
// ---------------------------------------------------------------------------
export function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

export async function checkBookingConflict(
  homestayId: string,
  checkIn: string,
  checkOut: string,
  roomId?: string,
): Promise<boolean> {
  try {
    // Check current user's own overlapping bookings first; for full availability,
    // confirmed host bookings are checked when host reviews, plus we check traveller's active requests.
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    const q = query(
      collection(db, 'bookings'),
      where('travellerId', '==', uid),
      where('homestayId', '==', homestayId),
      limit(20),
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const b = d.data() as Booking;
      if (b.status === 'pending' || b.status === 'confirmed') {
        if ((!roomId || !b.roomId || b.roomId === roomId) && datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)) {
          return true;
        }
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function createBooking(
  input: Omit<Booking, 'id' | 'status' | 'reviewed' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const path = 'bookings';
  try {
    const docRef = await addDoc(collection(db, path), {
      homestayId: sanitizeId(input.homestayId),
      homestayName: clampStr(input.homestayName, 120),
      village: clampStr(input.village, 80),
      roomId: input.roomId ? sanitizeId(input.roomId) : '',
      roomName: clampStr(input.roomName, 100),
      hostId: sanitizeId(input.hostId),
      travellerId: uid,
      travellerName: clampStr(input.travellerName, 100),
      checkIn: clampStr(input.checkIn, 20),
      checkOut: clampStr(input.checkOut, 20),
      nights: Math.max(1, Math.min(90, Number(input.nights) || 1)),
      guests: Math.max(1, Math.min(30, Number(input.guests) || 1)),
      selectedExperienceIds: sanitizeStringArray(input.selectedExperienceIds || [], 12, 128),
      selectedExperienceTitles: sanitizeStringArray(input.selectedExperienceTitles || [], 12, 120),
      baseStayTotal: Math.max(0, Number(input.baseStayTotal) || 0),
      experiencesTotal: Math.max(0, Number(input.experiencesTotal) || 0),
      totalPrice: Math.max(0, Number(input.totalPrice) || 0),
      specialRequests: clampStr(input.specialRequests, 800),
      alternativeDatesNote: '',
      paymentArrangement: clampStr(
        input.paymentArrangement ||
          'Request-based MVP booking: No online payment charged today. Settlement is arranged directly with the host upon confirmation.',
        300,
      ),
      status: 'pending',
      reviewed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Notify host
    await createNotification({
      userId: sanitizeId(input.hostId),
      actorId: uid,
      title: `New stay request for ${clampStr(input.homestayName, 60)}`,
      body: `${clampStr(input.travellerName, 50)} requested ${input.checkIn} to ${input.checkOut} (${input.guests} guests).`,
      linkPath: '/host',
    });

    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchTravellerBookings(uid: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('travellerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchHostBookings(hostId: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('hostId', '==', hostId), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateBookingStatus(
  booking: Booking,
  nextStatus: BookingStatus,
  alternativeDatesNote?: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  // Host double-booking prevention when confirming
  if (nextStatus === 'confirmed' && uid === booking.hostId) {
    const hostBookings = await fetchHostBookings(booking.hostId);
    const conflict = hostBookings.find(
      (b) =>
        b.id !== booking.id &&
        b.homestayId === booking.homestayId &&
        b.status === 'confirmed' &&
        (!booking.roomId || !b.roomId || b.roomId === booking.roomId) &&
        datesOverlap(booking.checkIn, booking.checkOut, b.checkIn, b.checkOut),
    );
    if (conflict) {
      throw new Error(
        `Dates overlap with an already confirmed booking (${conflict.checkIn} to ${conflict.checkOut}) for ${conflict.travellerName}.`,
      );
    }
  }

  const path = `bookings/${booking.id}`;
  try {
    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    };
    if (alternativeDatesNote !== undefined && uid === booking.hostId) {
      updatePayload.alternativeDatesNote = clampStr(alternativeDatesNote, 400);
    }
    await updateDoc(doc(db, 'bookings', booking.id), updatePayload);

    const recipientId = uid === booking.hostId ? booking.travellerId : booking.hostId;
    await createNotification({
      userId: recipientId,
      actorId: uid,
      title: `Booking ${nextStatus}: ${booking.homestayName}`,
      body:
        alternativeDatesNote && alternativeDatesNote.trim().length > 0
          ? `Host note: ${clampStr(alternativeDatesNote, 200)}`
          : `Reservation for ${booking.checkIn} to ${booking.checkOut} is now ${nextStatus}.`,
      linkPath: uid === booking.hostId ? '/dashboard' : '/host',
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('Dates overlap')) throw err;
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Messaging (Real-time Firestore listeners)
// ---------------------------------------------------------------------------
export function subscribeUserConversations(
  uid: string,
  roleField: 'travellerId' | 'hostId',
  onData: (items: Conversation[]) => void,
) {
  const path = 'conversations';
  const q = query(collection(db, path), where(roleField, '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Conversation));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeConversationMessages(
  conversationId: string,
  onData: (items: Message[]) => void,
) {
  const path = `conversations/${conversationId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Message));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function getOrCreateConversation(params: {
  travellerId: string;
  travellerName: string;
  hostId: string;
  hostName: string;
  homestayId?: string;
  homestayName?: string;
  bookingId?: string;
}): Promise<string> {
  const convId = sanitizeId(`conv_${params.travellerId}_${params.hostId}_${params.homestayId || 'general'}`);
  const convRef = doc(db, 'conversations', convId);
  try {
    const snap = await getDoc(convRef);
    if (!snap.exists()) {
      await setDoc(convRef, {
        travellerId: sanitizeId(params.travellerId),
        travellerName: clampStr(params.travellerName, 100),
        hostId: sanitizeId(params.hostId),
        hostName: clampStr(params.hostName, 100),
        homestayId: params.homestayId ? sanitizeId(params.homestayId) : '',
        homestayName: clampStr(params.homestayName, 120),
        bookingId: params.bookingId ? sanitizeId(params.bookingId) : '',
        lastMessage: '',
        unreadByTraveller: false,
        unreadByHost: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return convId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `conversations/${convId}`);
  }
}

export async function sendMessage(
  conversation: Conversation,
  senderName: string,
  text: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const cleanText = clampStr(text, 1500);
  if (!cleanText) return;

  const msgPath = `conversations/${conversation.id}/messages`;
  try {
    await addDoc(collection(db, msgPath), {
      conversationId: conversation.id,
      senderId: uid,
      senderName: clampStr(senderName, 100),
      text: cleanText,
      createdAt: serverTimestamp(),
    });

    const isTraveller = uid === conversation.travellerId;
    await updateDoc(doc(db, 'conversations', conversation.id), {
      lastMessage: clampStr(cleanText, 400),
      unreadByTraveller: !isTraveller,
      unreadByHost: isTraveller,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, msgPath);
  }
}

export async function markConversationRead(
  conversation: Conversation,
  uid: string,
): Promise<void> {
  const isTraveller = uid === conversation.travellerId;
  if (isTraveller && !conversation.unreadByTraveller) return;
  if (!isTraveller && !conversation.unreadByHost) return;

  try {
    await updateDoc(doc(db, 'conversations', conversation.id), {
      unreadByTraveller: isTraveller ? false : Boolean(conversation.unreadByTraveller),
      unreadByHost: !isTraveller ? false : Boolean(conversation.unreadByHost),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conversation.id}`);
  }
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
export async function fetchHomestayReviews(homestayId: string): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('homestayId', '==', homestayId),
      where('status', '==', 'published'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserReviews(uid: string): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('travellerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitReviewForBooking(
  booking: Booking,
  scores: {
    hospitality: number;
    cleanliness: number;
    foodQuality: number;
    location: number;
    culturalExperience: number;
    valueForMoney: number;
  },
  comment: string,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const overall = Number(
    (
      (scores.hospitality +
        scores.cleanliness +
        scores.foodQuality +
        scores.location +
        scores.culturalExperience +
        scores.valueForMoney) /
      6
    ).toFixed(1),
  );

  const reviewId = sanitizeId(`rev_${booking.id}`);
  const batch = writeBatch(db);
  batch.set(doc(db, 'reviews', reviewId), {
    bookingId: booking.id,
    homestayId: booking.homestayId,
    hostId: booking.hostId,
    travellerId: uid,
    travellerName: clampStr(booking.travellerName, 100),
    hospitality: scores.hospitality,
    cleanliness: scores.cleanliness,
    foodQuality: scores.foodQuality,
    location: scores.location,
    culturalExperience: scores.culturalExperience,
    valueForMoney: scores.valueForMoney,
    overallRating: overall,
    comment: clampStr(comment, 1500),
    status: 'published',
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'bookings', booking.id), {
    reviewed: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reviews/${reviewId}`);
  }
}

// ---------------------------------------------------------------------------
// Favorites / Wishlist
// ---------------------------------------------------------------------------
export async function fetchUserFavorites(uid: string): Promise<Favorite[]> {
  const path = 'favorites';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Favorite);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function toggleFavoriteItem(params: {
  itemType: FavoriteItemType;
  itemId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  currentlySaved: boolean;
}): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to save favourites');
  const favId = sanitizeId(`fav_${uid}_${params.itemType}_${params.itemId}`);
  const favRef = doc(db, 'favorites', favId);

  if (params.currentlySaved) {
    try {
      await deleteDoc(favRef);
      return false;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `favorites/${favId}`);
    }
  } else {
    try {
      await setDoc(favRef, {
        userId: uid,
        itemType: params.itemType,
        itemId: sanitizeId(params.itemId),
        title: clampStr(params.title, 120),
        subtitle: clampStr(params.subtitle, 140),
        imageUrl: clampStr(params.imageUrl, 500),
        createdAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `favorites/${favId}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Notifications & Reports
// ---------------------------------------------------------------------------
export async function createNotification(input: {
  userId: string;
  actorId: string;
  title: string;
  body: string;
  linkPath?: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: sanitizeId(input.userId),
      actorId: sanitizeId(input.actorId),
      title: clampStr(input.title, 120),
      body: clampStr(input.body, 400),
      linkPath: clampStr(input.linkPath, 200),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Notification creation errors should not break primary flow
  }
}

export function subscribeNotifications(
  uid: string,
  onData: (items: NotificationItem[]) => void,
) {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificationItem));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function submitReport(input: {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  try {
    await addDoc(collection(db, 'reports'), {
      reporterId: uid,
      targetType: input.targetType,
      targetId: sanitizeId(input.targetId),
      reason: clampStr(input.reason, 120),
      details: clampStr(input.details, 1200),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'reports');
  }
}

// ---------------------------------------------------------------------------
// Firebase Storage Photo Upload
// ---------------------------------------------------------------------------
export async function uploadListingPhoto(
  folder: 'homestays' | 'experiences' | 'avatars',
  file: File,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${folder}/${uid}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ---------------------------------------------------------------------------
// Admin Operations
// ---------------------------------------------------------------------------
export async function fetchAdminOverview() {
  try {
    const [usersSnap, hostsSnap, homestaysSnap, bookingsSnap, reportsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'hosts'), limit(100))),
      getDocs(query(collection(db, 'homestays'), limit(100))),
      getDocs(query(collection(db, 'bookings'), limit(100))),
      getDocs(query(collection(db, 'reports'), limit(100))),
    ]);

    return {
      users: usersSnap.docs.map((d) => d.data() as UserPublic),
      hosts: hostsSnap.docs.map((d) => d.data() as HostProfile),
      homestays: homestaysSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Homestay),
      bookings: bookingsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking),
      reports: reportsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as ReportItem),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_overview');
  }
}

export async function updateHostVerificationAdmin(
  hostUid: string,
  status: VerificationStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'hosts', hostUid), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
    if (auth.currentUser) {
      await createNotification({
        userId: hostUid,
        actorId: auth.currentUser.uid,
        title: `Host verification ${status}`,
        body:
          status === 'approved'
            ? 'Your host family profile has been approved.'
            : 'Your host verification request requires updates.',
        linkPath: '/host',
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `hosts/${hostUid}`);
  }
}

export async function updateHomestayStatusAdmin(
  homestayId: string,
  status: Homestay['status'],
): Promise<void> {
  try {
    await updateDoc(doc(db, 'homestays', homestayId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `homestays/${homestayId}`);
  }
}

export async function updateUserAccountStatusAdmin(
  userId: string,
  accountStatus: 'active' | 'suspended',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function updateReportStatusAdmin(
  reportId: string,
  status: ReportStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function isDemoCatalogSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'app_meta', 'seed_v1'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function seedDemoCatalogAdmin(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required');

  const batch = writeBatch(db);
  let count = 0;

  // Seed core homestays (marked isDemo: true, with current admin uid as demo host manager so live booking/chat works cleanly)
  for (const h of DEMO_HOMESTAYS) {
    const { id, ...rest } = h;
    batch.set(doc(db, 'homestays', id), {
      ...rest,
      hostId: uid,
      ratingAvg: rest.ratingAvg ?? 4.8,
      reviewCount: rest.reviewCount ?? 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  for (const exp of DEMO_EXPERIENCES.slice(0, 8)) {
    const { id, ...rest } = exp;
    batch.set(doc(db, 'experiences', id), {
      ...rest,
      hostId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  for (const dest of DEMO_DESTINATIONS.slice(0, 8)) {
    const { id: _id, isDemo: _d, interests: _i, ...rest } = dest;
    batch.set(doc(db, 'destinations', dest.slug), {
      ...rest,
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  batch.set(doc(db, 'app_meta', 'seed_v1'), {
    seededBy: uid,
    seededAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_demo_catalog');
  }
}
