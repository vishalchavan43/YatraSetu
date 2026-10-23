import { AnnouncementCategory, ChecklistCategory, FacilityCategory } from '../types/api';

export const FACILITY_CATEGORY_LABELS: Record<FacilityCategory, string> = {
  TEMPLE_RELIGIOUS: 'Temples & Religious Sites',
  RAILWAY_STATION: 'Railway Stations',
  BUS_STATION: 'Bus Stations',
  PUBLIC_TRANSPORT: 'Public Transport Info',
  PARKING_AREA: 'Parking Areas',
  MEDICAL_FACILITY: 'Medical Facilities',
  PUBLIC_TOILET: 'Public Toilets',
  DRINKING_WATER: 'Drinking Water Points',
  FOOD_REST: 'Food & Shaded Rest',
  ACCOMMODATION_INFO: 'Accommodation Guidance',
  HELP_DESK: 'Pilgrim Help Desks',
  VERIFIED_EMERGENCY_RESOURCE: 'Verified Emergency Resources',
  ACCESSIBILITY_INFO: 'Accessibility & Senior Support',
};

export const ANNOUNCEMENT_CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  TRAVEL_GUIDANCE: 'Travel Guidance',
  TRANSPORT_CHANGES: 'Transport Changes',
  PUBLIC_ADVISORIES: 'Public Advisories',
  EVENT_UPDATES: 'Event Updates',
  GENERAL_INFORMATION: 'General Information',
};

export const CHECKLIST_CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  DOCUMENTS: 'Documents & IDs',
  MEDICINES: 'Medicines & Health',
  CLOTHING: 'Clothing & Footwear',
  TRANSPORT: 'Transport & Tickets',
  ACCOMMODATION: 'Accommodation',
  COMMUNICATION: 'Power & Communication',
  MEETING_ARRANGEMENTS: 'Meeting Arrangements',
  OTHER: 'General Items',
};
