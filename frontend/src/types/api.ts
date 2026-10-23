export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type VerificationStatus =
  | 'SAMPLE_UNVERIFIED'
  | 'COMMUNITY_SUBMITTED'
  | 'ADMIN_REVIEWED'
  | 'PUBLIC_SOURCE_VERIFIED';

export type PublicationStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'ARCHIVED';

export type FacilityCategory =
  | 'TEMPLE_RELIGIOUS'
  | 'RAILWAY_STATION'
  | 'BUS_STATION'
  | 'PUBLIC_TRANSPORT'
  | 'PARKING_AREA'
  | 'MEDICAL_FACILITY'
  | 'PUBLIC_TOILET'
  | 'DRINKING_WATER'
  | 'FOOD_REST'
  | 'ACCOMMODATION_INFO'
  | 'HELP_DESK'
  | 'VERIFIED_EMERGENCY_RESOURCE'
  | 'ACCESSIBILITY_INFO';

export type AnnouncementCategory =
  | 'TRAVEL_GUIDANCE'
  | 'TRANSPORT_CHANGES'
  | 'PUBLIC_ADVISORIES'
  | 'EVENT_UPDATES'
  | 'GENERAL_INFORMATION';

export type GroupVisibility = 'PRIVATE' | 'SHAREABLE_SUMMARY';
export type GroupStatus = 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
export type ModerationStatus = 'NORMAL' | 'FLAGGED' | 'SUSPENDED';
export type MemberRole = 'ORGANIZER' | 'PARTICIPANT';
export type ConfirmationStatus = 'PENDING' | 'CONFIRMED' | 'TENTATIVE' | 'DECLINED';
export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type TravelMode = 'INDIVIDUAL' | 'FAMILY' | 'GROUP';

export type ChecklistCategory =
  | 'DOCUMENTS'
  | 'MEDICINES'
  | 'CLOTHING'
  | 'TRANSPORT'
  | 'ACCOMMODATION'
  | 'COMMUNICATION'
  | 'MEETING_ARRANGEMENTS'
  | 'OTHER';

export type NotificationType =
  | 'GROUP_INVITATION'
  | 'JOIN_REQUEST'
  | 'JOIN_APPROVED'
  | 'JOIN_REJECTED'
  | 'ITINERARY_UPDATED'
  | 'TASK_ASSIGNED'
  | 'GROUP_UPDATE'
  | 'SYSTEM_NOTICE';

export type FeedbackCategory =
  | 'GENERAL_FEEDBACK'
  | 'BUG_REPORT'
  | 'FEATURE_REQUEST'
  | 'ACCESSIBILITY'
  | 'USABILITY';

export type FeedbackStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'ARCHIVED';

export type ReportTargetType =
  | 'DESTINATION'
  | 'FACILITY'
  | 'ANNOUNCEMENT'
  | 'FAQ'
  | 'GROUP'
  | 'OTHER';

export type ReportReason =
  | 'INACCURATE_INFORMATION'
  | 'OUTDATED_DETAILS'
  | 'SPAM_OR_MISUSE'
  | 'PRIVACY_CONCERN'
  | 'SAFETY_CONCERN'
  | 'OTHER';

export type ReportStatus = 'PENDING' | 'REVIEWED_FIXED' | 'DISMISSED' | 'ACTION_TAKEN';

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: SupportedLanguage;
  emailVerified: boolean;
  roles: string[];
  createdAt: string;
}

export interface AuthSessionResponse {
  user: UserSummary;
  accessToken: string;
  refreshToken: string;
  xsrfToken: string;
  expiresInSeconds: number;
  emailDeliveryMode: string;
  devVerificationToken?: string | null;
}

export interface UserProfile {
  userId: string;
  email: string;
  displayName: string;
  preferredLanguage: SupportedLanguage;
  emailVerified: boolean;
  roles: string[];
  homeCity: string | null;
  homeState: string | null;
  emergencyNote: string | null;
  dietaryNotes: string | null;
  mobilityAccessibilityNeeds: string | null;
  shareContactWithOrganizers: boolean;
  optionalContactPhone: string | null;
  defaultAccompanyingCount: number;
  updatedAt: string;
}

export interface ActiveSession {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface PilgrimageEvent {
  id: number;
  slug: string;
  name: string;
  region: string;
  state: string;
  description: string;
  expectedYear: number | null;
  active: boolean;
  sampleData: boolean;
}

export interface Destination {
  id: number;
  eventId: number | null;
  slug: string;
  name: string;
  nameHi: string | null;
  nameMr: string | null;
  summary: string;
  description: string;
  locationText: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  visitingNotes: string | null;
  accessibilityNotes: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  publicationStatus: PublicationStatus;
  contentLanguage: string;
  sampleData: boolean;
  updatedAt: string;
}

export interface Facility {
  id: number;
  destinationId: number | null;
  name: string;
  category: FacilityCategory;
  description: string;
  addressText: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  verifiedContact: string | null;
  accessibilityDetails: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  publicationStatus: PublicationStatus;
  sponsored: boolean;
  sponsorshipDisclosure: string | null;
  contentLanguage: string;
  sampleData: boolean;
  updatedAt: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  category: AnnouncementCategory;
  publicationDate: string | null;
  expirationDate: string | null;
  sourceName: string;
  sourceUrl: string | null;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  contentLanguage: string;
  sampleData: boolean;
  updatedAt: string;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  sourceName: string | null;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  contentLanguage: string;
  sampleData: boolean;
  updatedAt: string;
}

export interface GlobalSearchResponse {
  query: string;
  destinations: Destination[];
  facilities: Facility[];
  announcements: Announcement[];
  faqs: FaqItem[];
}

export interface PlatformStatus {
  environment: string;
  smtpConfigured: boolean;
  sampleDataSeeded: boolean;
  activeEvents: PilgrimageEvent[];
  publicSettings: Record<string, string>;
}

export interface GroupSummary {
  id: string;
  name: string;
  description: string | null;
  destinationId: number | null;
  destinationLabel: string;
  arrivalDate: string;
  departureDate: string;
  preferredLanguage: SupportedLanguage;
  visibility: GroupVisibility;
  joinApprovalRequired: boolean;
  organizerContactPreference: string | null;
  travelNotes: string | null;
  maxMembers: number;
  shareSlug: string | null;
  shareEnabled: boolean;
  status: GroupStatus;
  moderationStatus: ModerationStatus;
  myRole: MemberRole;
  myConfirmationStatus: ConfirmationStatus;
  myAccompanyingFamilyCount: number;
  memberCount: number;
  totalHeadcount: number;
  pendingJoinRequests: number;
  openTaskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  membershipId: number;
  userId: string;
  displayName: string;
  role: MemberRole;
  confirmationStatus: ConfirmationStatus;
  accompanyingFamilyCount: number;
  emergencyContactShared: boolean;
  sharedContactPhone: string | null;
  sharedEmergencyNote: string | null;
  joinedAt: string;
}

export interface GroupInvitation {
  id: string;
  groupId: string;
  inviteCode: string;
  inviteToken: string;
  label: string | null;
  maxUses: number | null;
  useCount: number;
  expiresAt: string | null;
  revoked: boolean;
  createdAt: string;
}

export interface JoinRequestItem {
  id: number;
  groupId: string;
  groupName: string;
  userId: string;
  requesterDisplayName: string;
  message: string | null;
  accompanyingFamilyCount: number;
  status: JoinRequestStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ItineraryItem {
  id: number;
  groupId: string;
  groupName: string;
  activityDate: string;
  startTime: string | null;
  endTime: string | null;
  title: string;
  description: string | null;
  locationName: string;
  destinationId: number | null;
  latitude: number | null;
  longitude: number | null;
  preparationNotes: string | null;
  sortOrder: number;
  creatorDisplayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupTask {
  id: number;
  groupId: string;
  category: ChecklistCategory;
  title: string;
  description: string | null;
  assignedToUserId: string | null;
  assignedToDisplayName: string | null;
  dueDate: string | null;
  completed: boolean;
  completedByDisplayName: string | null;
  completedAt: string | null;
  sampleContent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingPoint {
  id: number;
  groupId: string;
  name: string;
  description: string | null;
  addressText: string;
  latitude: number | null;
  longitude: number | null;
  meetingDate: string | null;
  meetingTime: string | null;
  instructions: string | null;
  fallbackPoint: boolean;
  updatedAt: string;
}

export interface PublicSharedGroupSummary {
  groupName: string;
  description: string | null;
  destinationLabel: string;
  arrivalDate: string;
  departureDate: string;
  preferredLanguage: string;
  status: GroupStatus;
  travelNotes: string | null;
  confirmedParticipantCount: number;
  itinerary: Array<{
    activityDate: string;
    startTime: string | null;
    endTime: string | null;
    title: string;
    locationName: string;
    preparationNotes: string | null;
  }>;
  meetingPoints: Array<{
    name: string;
    addressText: string;
    latitude: number | null;
    longitude: number | null;
    meetingDate: string | null;
    meetingTime: string | null;
    instructions: string | null;
    fallbackPoint: boolean;
  }>;
}

export interface GeneratedPlanGuidance {
  durationDays: number;
  keyPreparationTips: string[];
  suggestedItems: Array<{
    category: ChecklistCategory;
    title: string;
    rationale: string;
    recommendedDaysBefore: number;
  }>;
  verifiedOrSampleNearbyFacilities: Facility[];
  disclaimer: string;
}

export interface UserPlan {
  id: number;
  title: string;
  destinationId: number | null;
  destinationName: string;
  arrivalDate: string;
  departureDate: string;
  travelMode: TravelMode;
  travelerCount: number;
  elderlyOrAccessibilityNeeds: boolean;
  travelingWithChildren: boolean;
  preferredLanguage: SupportedLanguage;
  accommodationPlan: string | null;
  transportPlan: string | null;
  preferencesNotes: string | null;
  guidance: GeneratedPlanGuidance;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: number;
  planId: number | null;
  category: ChecklistCategory;
  title: string;
  notes: string | null;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  defaultTemplate: boolean;
  sampleContent: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  actionUrl: string | null;
  readAt: string | null;
  emailStatus: string;
  createdAt: string;
}

export interface NotificationPreferences {
  inAppGroupUpdates: boolean;
  inAppItineraryChanges: boolean;
  inAppTaskAssignments: boolean;
  emailImportantUpdates: boolean;
  emailJoinEvents: boolean;
  serverSmtpConfigured: boolean;
}

export interface FeedbackItem {
  id: number;
  userId: string | null;
  name: string | null;
  email: string | null;
  category: FeedbackCategory;
  subject: string;
  message: string;
  pagePath: string | null;
  status: FeedbackStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentReportItem {
  id: number;
  reporterUserId: string | null;
  reporterEmail: string | null;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string | null;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolutionNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  actorUserId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: string;
  emailVerified: boolean;
  active: boolean;
  roles: string[];
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminGroupItem {
  id: string;
  name: string;
  destinationLabel: string;
  creatorEmail: string;
  status: GroupStatus;
  moderationStatus: ModerationStatus;
  memberCount: number;
  createdAt: string;
}

export interface ApplicationSettingItem {
  settingKey: string;
  settingValue: string;
  category: string;
  description: string | null;
  publicVisible: boolean;
  updatedAt: string;
}

export interface AdminOverview {
  activeUsers: number;
  activeGroups: number;
  publishedDestinations: number;
  publishedFacilities: number;
  publishedAnnouncements: number;
  openFeedbackCount: number;
  pendingReportsCount: number;
  aggregateEventsByType: Record<string, number>;
  recentFeedback: FeedbackItem[];
  recentPendingReports: ContentReportItem[];
  recentAuditActivity: AuditLogItem[];
}
