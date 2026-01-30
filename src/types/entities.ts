/**
 * Help Scout Entity Types
 *
 * Type definitions for Help Scout Mailbox API v2 entities.
 */

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  /** Page number (1-indexed) */
  page?: number;
}

export interface PageInfo {
  /** Results per page */
  size: number;
  /** Total number of elements */
  totalElements: number;
  /** Total number of pages */
  totalPages: number;
  /** Current page number (0-indexed) */
  number: number;
}

export interface PaginatedResponse<T> {
  /** Array of items */
  items: T[];
  /** Number of items in this response */
  count: number;
  /** Total count (if available) */
  total?: number;
  /** Whether more items are available */
  hasMore: boolean;
  /** Next page number */
  nextPage?: number;
}

// =============================================================================
// Conversation
// =============================================================================

export interface Conversation {
  id: number;
  number: number;
  threadCount?: number;
  type: 'email' | 'chat' | 'phone';
  folderId: number;
  status: 'active' | 'pending' | 'closed' | 'spam';
  state: 'published' | 'draft' | 'deleted';
  subject: string;
  preview: string;
  mailboxId: number;
  assignee?: Assignee;
  createdBy?: CreatedBy;
  createdAt: string;
  closedBy?: number;
  closedByUser?: { id: number; first: string; last: string; email: string };
  closedAt?: string;
  userUpdatedAt?: string;
  customerWaitingSince?: { time: string; friendly: string };
  source?: { type: string; via: string };
  tags?: Tag[];
  cc?: string[];
  bcc?: string[];
  primaryCustomer: Customer;
  customFields?: CustomField[];
}

export interface ConversationDetail extends Conversation {
  threads: Thread[];
}

export interface Assignee {
  id: number;
  first: string;
  last: string;
  email?: string;
}

export interface CreatedBy {
  id: number;
  type: 'user' | 'customer';
  email?: string;
}

export interface ConversationCreateInput {
  subject: string;
  type: 'email' | 'chat' | 'phone';
  mailboxId: number;
  status: 'active' | 'pending' | 'closed';
  customer: { id?: number; email?: string; firstName?: string; lastName?: string };
  threads: ThreadInput[];
  assignTo?: number;
  tags?: string[];
  fields?: Array<{ id: number; value: string }>;
  createdAt?: string;
  autoReply?: boolean;
  imported?: boolean;
  closedAt?: string;
}

export interface ConversationUpdateOperation {
  op: 'add' | 'move' | 'remove' | 'replace';
  path: string;
  value?: string | number | boolean;
}

// =============================================================================
// Thread
// =============================================================================

export interface Thread {
  id: number;
  type: 'customer' | 'message' | 'note' | 'chat' | 'phone' | 'reply' | 'forwardparent' | 'forwardchild';
  status: 'active' | 'closed' | 'pending' | 'spam';
  state: 'published' | 'draft' | 'hidden' | 'bounced' | 'review';
  body: string;
  source?: { type: string; via: string };
  customer?: Customer;
  createdBy?: { id: number; type: 'user' | 'customer'; email?: string; first?: string; last?: string };
  assignedTo?: Assignee;
  savedReplyId?: number;
  to?: string[];
  cc?: string[];
  bcc?: string[];
  createdAt: string;
  openedAt?: string;
  attachments?: Attachment[];
}

export interface ThreadInput {
  type: 'customer' | 'reply' | 'note' | 'phone' | 'chat';
  text: string;
  customer?: { id?: number; email?: string; firstName?: string; lastName?: string };
  user?: number;
  imported?: boolean;
  createdAt?: string;
  attachments?: AttachmentInput[];
  cc?: string[];
  bcc?: string[];
}

export interface ReplyInput {
  text: string;
  customer: { id: number };
  draft?: boolean;
  imported?: boolean;
  status?: 'active' | 'closed' | 'pending';
  user?: number;
  assignTo?: number;
  cc?: string[];
  bcc?: string[];
  createdAt?: string;
  attachments?: AttachmentInput[];
}

export interface NoteInput {
  text: string;
  user?: number;
  status?: 'active' | 'closed' | 'pending';
  imported?: boolean;
  createdAt?: string;
  attachments?: AttachmentInput[];
}

export interface CustomerThreadInput {
  text: string;
  customer: { id?: number; email?: string; firstName?: string; lastName?: string };
  imported?: boolean;
  cc?: string[];
  bcc?: string[];
  createdAt?: string;
  attachments?: AttachmentInput[];
}

// =============================================================================
// Attachment
// =============================================================================

export interface Attachment {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  url?: string;
}

export interface AttachmentInput {
  fileName: string;
  mimeType: string;
  data: string; // base64 encoded
}

// =============================================================================
// Customer
// =============================================================================

export interface Customer {
  id: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  photoUrl?: string;
  photoType?: string;
  gender?: 'male' | 'female' | 'unknown';
  age?: string;
  organization?: string;
  organizationId?: number;
  jobTitle?: string;
  location?: string;
  background?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerDetail extends Customer {
  emails: CustomerEmail[];
  phones: CustomerPhone[];
  chats: CustomerChat[];
  socialProfiles: CustomerSocialProfile[];
  websites: CustomerWebsite[];
  address?: CustomerAddress;
  properties?: CustomerProperty[];
}

export interface CustomerEmail {
  id?: number;
  value: string;
  type: 'home' | 'work' | 'other';
}

export interface CustomerPhone {
  id?: number;
  value: string;
  type: 'home' | 'work' | 'mobile' | 'fax' | 'pager' | 'other';
}

export interface CustomerChat {
  id?: number;
  value: string;
  type: 'aim' | 'gtalk' | 'icq' | 'msn' | 'other' | 'qq' | 'skype' | 'xmpp' | 'yahoo';
}

export interface CustomerSocialProfile {
  id?: number;
  value: string;
  type:
    | 'aboutme'
    | 'facebook'
    | 'flickr'
    | 'forsquare'
    | 'google'
    | 'googleplus'
    | 'instagram'
    | 'linkedin'
    | 'other'
    | 'quora'
    | 'tungleme'
    | 'twitter'
    | 'youtube';
}

export interface CustomerWebsite {
  id?: number;
  value: string;
}

export interface CustomerAddress {
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  lines?: string[];
}

export interface CustomerProperty {
  slug: string;
  name: string;
  value: string;
  type: string;
  text?: string;
  source?: string;
}

export interface CustomerCreateInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  jobTitle?: string;
  organization?: string;
  organizationId?: number;
  photoUrl?: string;
  photoType?: string;
  location?: string;
  background?: string;
  gender?: 'male' | 'female' | 'unknown';
  age?: string;
  emails?: Array<{ value: string; type: string }>;
  phones?: Array<{ value: string; type: string }>;
  chats?: Array<{ value: string; type: string }>;
  socialProfiles?: Array<{ value: string; type: string }>;
  websites?: Array<{ value: string }>;
  address?: CustomerAddress;
  properties?: Array<{ slug: string; value: string }>;
}

export interface CustomerUpdateOperation {
  op: 'add' | 'remove' | 'replace';
  path: string;
  value?: unknown;
}

// =============================================================================
// Mailbox (Inbox)
// =============================================================================

export interface Mailbox {
  id: number;
  name: string;
  slug: string;
  email: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MailboxFolder {
  id: number;
  name: string;
  type: string;
  userId?: number;
  totalCount: number;
  activeCount: number;
  updatedAt?: string;
}

export interface MailboxField {
  id: number;
  name: string;
  type: 'singleline' | 'multiline' | 'dropdown' | 'date' | 'number' | 'checkbox';
  order: number;
  required: boolean;
  options?: Array<{ id: number; label: string; order: number }>;
}

// =============================================================================
// User
// =============================================================================

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: 'owner' | 'admin' | 'user' | 'light user';
  timezone: string;
  type: 'team' | 'user';
  photoUrl?: string;
  createdAt: string;
  updatedAt?: string;
  mention?: string;
  initials?: string;
  jobTitle?: string;
  phone?: string;
  alternateEmails?: string[];
}

// =============================================================================
// Tag
// =============================================================================

export interface Tag {
  id: number;
  name: string;
  slug: string;
  color: string;
  ticketCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

// =============================================================================
// Custom Field
// =============================================================================

export interface CustomField {
  id: number;
  name: string;
  value: string;
  type?: string;
}

// =============================================================================
// Workflow
// =============================================================================

export interface Workflow {
  id: number;
  mailboxId: number;
  type: 'manual' | 'automatic';
  status: 'active' | 'inactive' | 'invalid';
  order: number;
  name: string;
  createdAt: string;
  modifiedAt: string;
}

// =============================================================================
// Webhook
// =============================================================================

export interface Webhook {
  id: number;
  url: string;
  state: 'enabled' | 'disabled';
  events: string[];
  notification: boolean;
  payloadVersion: string;
  label?: string;
  mailboxIds?: number[];
  createdAt?: string;
  modifiedAt?: string;
  secret?: string;
}

export interface WebhookCreateInput {
  url: string;
  events: string[];
  secret: string;
  payloadVersion?: string;
  label?: string;
  notification?: boolean;
  mailboxIds?: number[];
}

export interface WebhookUpdateInput {
  url?: string;
  events?: string[];
  secret?: string;
  label?: string;
  notification?: boolean;
  state?: 'enabled' | 'disabled';
  mailboxIds?: number[];
}

// =============================================================================
// Team
// =============================================================================

export interface Team {
  id: number;
  name: string;
  initials?: string;
  photoUrl?: string;
  mention?: string;
  createdAt?: string;
  updatedAt?: string;
}

// =============================================================================
// Saved Reply
// =============================================================================

export interface SavedReply {
  id: number;
  mailboxId: number;
  name: string;
  text: string;
  createdAt?: string;
  modifiedAt?: string;
  createdBy?: { id: number; firstName: string; lastName: string };
  modifiedBy?: { id: number; firstName: string; lastName: string };
}

export interface SavedReplyCreateInput {
  name: string;
  text: string;
}

// =============================================================================
// Rating
// =============================================================================

export interface Rating {
  id: number;
  threadId: number;
  rating: 'great' | 'okay' | 'bad';
  comments?: string;
  createdAt: string;
  customer?: { id: number; firstName: string; lastName: string; email: string };
}

// =============================================================================
// Report Types
// =============================================================================

export interface CompanyReport {
  filterTags: Array<{ id: number; name: string }>;
  busiesttimeofday: Array<{ hour: number; count: number }>;
  busiestday: Array<{ day: number; hour: number; count: number }>;
  current: ReportMetrics;
  previous?: ReportMetrics;
  deltas?: Record<string, number>;
}

export interface ReportMetrics {
  startDate: string;
  endDate: string;
  totalConversations: number;
  conversationsCreated: number;
  newConversations: number;
  customers: number;
  conversationsPerDay: number;
  closed: number;
  replies: number;
  resolvedOnFirstReply: number;
  resolved: number;
  handleTime: number;
  responseTime: number;
  firstResponseTime: number;
  repliesPerConversation: number;
  repliesSent: number;
}

// =============================================================================
// Organization
// =============================================================================

export interface Organization {
  id: number;
  name: string;
  website?: string;
  description?: string;
  location?: string;
  logoUrl?: string;
  note?: string;
  domains?: string[];
  phones?: Array<{ value: string; type: string }>;
  brandColor?: string;
  customerCount?: number;
  conversationCount?: number;
  lastInteractionAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrganizationCreateInput {
  name: string;
  website?: string;
  description?: string;
  location?: string;
  logoUrl?: string;
  note?: string;
  domains?: string[];
  phones?: Array<{ value: string; type: string }>;
  brandColor?: string;
}

export interface OrganizationUpdateInput {
  name?: string;
  website?: string;
  description?: string;
  location?: string;
  logoUrl?: string;
  note?: string;
  domains?: string[];
  phones?: Array<{ value: string; type: string }>;
  brandColor?: string;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';
