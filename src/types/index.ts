export type UserRole = 'traveller' | 'host';
export type AccountStatus = 'active' | 'suspended';
export type HimalayanState = 'Uttarakhand' | 'Himachal Pradesh';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export type HomestayStatus = 'published' | 'pending_review' | 'draft' | 'suspended';
export type MealPlanType = 'included' | 'additional_cost' | 'self_catering';
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';
export type FavoriteItemType = 'homestay' | 'destination' | 'experience';
export type ReportTargetType = 'homestay' | 'host' | 'experience' | 'user';
export type ReportStatus = 'open' | 'reviewed' | 'resolved';

export const HOMESTAY_CATEGORIES = [
  'Traditional Himalayan Homes',
  'Farmstay Experiences',
  'Remote Mountain Homestays',
  'Family-Run Homestays',
  'Village Heritage Homes',
  'Riverside Homestays',
  'Offbeat Mountain Retreats',
] as const;

export type HomestayCategory = (typeof HOMESTAY_CATEGORIES)[number];

export const EXPERIENCE_CATEGORIES = [
  'Traditional Himalayan Cooking',
  'Farming and Agriculture',
  'Village Lifestyle',
  'Traditional Food Preparation',
  'Local Festivals and Cultural Activities',
  'Village Walking Tours',
  'Mountain Trekking',
  'Birdwatching and Nature Exploration',
  'Traditional Handicrafts',
  'Local Music and Folk Traditions',
  'Shepherd and Livestock Experiences',
  'Bonfire and Stargazing',
] as const;

export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

export interface UserPublic {
  uid: string;
  displayName: string;
  role: UserRole;
  photoUrl?: string;
  bio?: string;
  preferredRegion?: string;
  accountStatus: AccountStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  emergencyContact?: string;
  address?: string;
  updatedAt?: unknown;
}

export interface HostProfile {
  uid: string;
  familyName: string;
  primaryHostName: string;
  village: string;
  district: string;
  state: HimalayanState;
  languagesSpoken?: string[];
  familyStory: string;
  emergencyPhone?: string;
  idVerificationRef?: string;
  verificationStatus: VerificationStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Homestay {
  id: string;
  hostId: string;
  homestayName: string;
  hostFamilyName: string;
  village: string;
  district: string;
  state: HimalayanState;
  regionSlug?: string;
  category: HomestayCategory;
  description: string;
  images: string[];
  roomImages?: string[];
  totalRooms: number;
  maxGuests: number;
  roomType: string;
  pricePerNight: number;
  facilities?: string[];
  traditionalFoodAvailable: boolean;
  mealPlanType: MealPlanType;
  confirmedDishes?: string[];
  heatingInfo?: string;
  bathroomInfo?: string;
  internetInfo?: string;
  parkingInfo?: string;
  nearbyAttractions?: string[];
  accessibilityInfo?: string;
  houseRules?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  availableFrom?: string;
  availableTo?: string;
  ratingAvg?: number;
  reviewCount?: number;
  status: HomestayStatus;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Room {
  id: string;
  homestayId: string;
  hostId: string;
  roomName: string;
  roomType: string;
  maxGuests: number;
  pricePerNight: number;
  bedConfiguration?: string;
  heatingType?: string;
  bathroomType?: string;
  isAvailable: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Experience {
  id: string;
  hostId: string;
  homestayId?: string;
  title: string;
  category: ExperienceCategory;
  village: string;
  state: HimalayanState;
  hostFamilyName: string;
  description: string;
  imageUrl?: string;
  duration: string;
  pricePerPerson: number;
  maxParticipants: number;
  availabilityNote?: string;
  safetyInfo?: string;
  voluntaryConsentConfirmed: boolean;
  isActive: boolean;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Booking {
  id: string;
  homestayId: string;
  homestayName: string;
  village: string;
  roomId?: string;
  roomName?: string;
  hostId: string;
  travellerId: string;
  travellerName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  selectedExperienceIds?: string[];
  selectedExperienceTitles?: string[];
  baseStayTotal: number;
  experiencesTotal: number;
  totalPrice: number;
  specialRequests?: string;
  alternativeDatesNote?: string;
  paymentArrangement?: string;
  status: BookingStatus;
  reviewed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  travellerId: string;
  travellerName: string;
  hostId: string;
  hostName: string;
  homestayId?: string;
  homestayName?: string;
  bookingId?: string;
  lastMessage?: string;
  unreadByTraveller?: boolean;
  unreadByHost?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

export interface Review {
  id: string;
  bookingId: string;
  homestayId: string;
  hostId: string;
  travellerId: string;
  travellerName: string;
  hospitality: number;
  cleanliness: number;
  foodQuality: number;
  location: number;
  culturalExperience: number;
  valueForMoney: number;
  overallRating: number;
  comment: string;
  status: 'published' | 'hidden';
  createdAt?: unknown;
}

export interface Favorite {
  id: string;
  userId: string;
  itemType: FavoriteItemType;
  itemId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  createdAt?: unknown;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  state: HimalayanState;
  region?: string;
  altitude?: string;
  introduction: string;
  localCulture?: string;
  bestTimeToVisit: string;
  nearbyAttractions?: string[];
  localCuisine?: string[];
  travelInfo?: string;
  responsibleTourism?: string;
  imageUrl?: string;
  interests?: string[];
  isPublished: boolean;
  isDemo?: boolean;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  actorId: string;
  title: string;
  body: string;
  linkPath?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CuisineDish {
  id: string;
  name: string;
  state: HimalayanState;
  region: string;
  ingredients: string[];
  description: string;
  culturalNote: string;
  imageUrl: string;
  isDemo: boolean;
}
