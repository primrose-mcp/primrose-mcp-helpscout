/**
 * Help Scout API Client
 *
 * Implements the Help Scout Mailbox API v2.
 * Reference: https://developer.helpscout.com/mailbox-api/
 */

import type {
  Conversation,
  ConversationCreateInput,
  ConversationDetail,
  ConversationUpdateOperation,
  Customer,
  CustomerCreateInput,
  CustomerDetail,
  CustomerThreadInput,
  CustomerUpdateOperation,
  Mailbox,
  MailboxField,
  MailboxFolder,
  NoteInput,
  Organization,
  OrganizationCreateInput,
  OrganizationUpdateInput,
  PageInfo,
  PaginatedResponse,
  Rating,
  ReplyInput,
  SavedReply,
  SavedReplyCreateInput,
  Tag,
  Team,
  Thread,
  User,
  Webhook,
  WebhookCreateInput,
  WebhookUpdateInput,
  Workflow,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, HelpScoutApiError, NotFoundError, RateLimitError } from './utils/errors.js';

// =============================================================================
// Configuration
// =============================================================================

const API_BASE_URL = 'https://api.helpscout.net/v2';

// =============================================================================
// Help Scout Client Interface
// =============================================================================

export interface HelpScoutClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Conversations
  listConversations(params?: ConversationListParams): Promise<PaginatedResponse<Conversation>>;
  getConversation(id: number, embed?: string): Promise<ConversationDetail>;
  createConversation(input: ConversationCreateInput): Promise<{ id: number; location: string }>;
  updateConversation(id: number, operations: ConversationUpdateOperation[]): Promise<void>;
  deleteConversation(id: number): Promise<void>;

  // Threads
  listThreads(conversationId: number, page?: number): Promise<PaginatedResponse<Thread>>;
  createReply(conversationId: number, input: ReplyInput): Promise<{ id: number }>;
  createNote(conversationId: number, input: NoteInput): Promise<{ id: number }>;
  createCustomerThread(conversationId: number, input: CustomerThreadInput): Promise<{ id: number }>;

  // Customers
  listCustomers(params?: CustomerListParams): Promise<PaginatedResponse<Customer>>;
  getCustomer(id: number): Promise<CustomerDetail>;
  createCustomer(input: CustomerCreateInput): Promise<{ id: number; location: string }>;
  updateCustomer(id: number, operations: CustomerUpdateOperation[]): Promise<void>;
  deleteCustomer(id: number): Promise<void>;

  // Mailboxes
  listMailboxes(page?: number): Promise<PaginatedResponse<Mailbox>>;
  getMailbox(id: number): Promise<Mailbox>;
  listMailboxFolders(mailboxId: number, page?: number): Promise<PaginatedResponse<MailboxFolder>>;
  listMailboxFields(mailboxId: number, page?: number): Promise<PaginatedResponse<MailboxField>>;

  // Users
  listUsers(params?: UserListParams): Promise<PaginatedResponse<User>>;
  getUser(id: number): Promise<User>;
  getCurrentUser(): Promise<User>;

  // Tags
  listTags(page?: number): Promise<PaginatedResponse<Tag>>;

  // Workflows
  listWorkflows(params?: WorkflowListParams): Promise<PaginatedResponse<Workflow>>;
  runWorkflow(workflowId: number, conversationIds: number[]): Promise<void>;
  updateWorkflowStatus(workflowId: number, status: 'active' | 'inactive'): Promise<void>;

  // Webhooks
  listWebhooks(page?: number): Promise<PaginatedResponse<Webhook>>;
  getWebhook(id: number): Promise<Webhook>;
  createWebhook(input: WebhookCreateInput): Promise<{ id: number; location: string }>;
  updateWebhook(id: number, input: WebhookUpdateInput): Promise<void>;
  deleteWebhook(id: number): Promise<void>;

  // Teams
  listTeams(page?: number): Promise<PaginatedResponse<Team>>;
  listTeamMembers(teamId: number, page?: number): Promise<PaginatedResponse<User>>;

  // Saved Replies
  listSavedReplies(mailboxId: number, page?: number): Promise<PaginatedResponse<SavedReply>>;
  getSavedReply(mailboxId: number, savedReplyId: number): Promise<SavedReply>;
  createSavedReply(mailboxId: number, input: SavedReplyCreateInput): Promise<{ id: number; location: string }>;
  updateSavedReply(mailboxId: number, savedReplyId: number, input: SavedReplyCreateInput): Promise<void>;
  deleteSavedReply(mailboxId: number, savedReplyId: number): Promise<void>;

  // Ratings
  listRatings(params: RatingListParams): Promise<PaginatedResponse<Rating>>;

  // Organizations
  listOrganizations(params?: OrganizationListParams): Promise<PaginatedResponse<Organization>>;
  getOrganization(id: number): Promise<Organization>;
  createOrganization(input: OrganizationCreateInput): Promise<{ id: number; location: string }>;
  updateOrganization(id: number, input: OrganizationUpdateInput): Promise<void>;
  deleteOrganization(id: number): Promise<void>;
}

// =============================================================================
// Parameter Types
// =============================================================================

export interface ConversationListParams {
  mailbox?: number;
  folder?: number;
  status?: 'active' | 'pending' | 'closed' | 'spam' | 'open' | 'all';
  tag?: string;
  assignedTo?: number;
  modifiedSince?: string;
  number?: number;
  sortField?: 'createdAt' | 'customerEmail' | 'status' | 'subject';
  sortOrder?: 'asc' | 'desc';
  query?: string;
  customFieldsByIds?: string;
  page?: number;
}

export interface CustomerListParams {
  mailbox?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  modifiedSince?: string;
  sortField?: 'createdAt' | 'firstName' | 'lastName' | 'modifiedAt';
  sortOrder?: 'asc' | 'desc';
  query?: string;
  page?: number;
}

export interface UserListParams {
  email?: string;
  mailbox?: number;
  page?: number;
}

export interface WorkflowListParams {
  mailboxId?: number;
  type?: 'manual' | 'automatic';
  page?: number;
}

export interface RatingListParams {
  start: string; // ISO date
  end: string; // ISO date
  mailbox?: number;
  rating?: 'great' | 'okay' | 'bad';
  sortField?: 'rating' | 'modifiedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
}

export interface OrganizationListParams {
  sort?: string; // e.g., 'name,asc' or 'lastInteractionAt,desc'
  page?: number;
}

// =============================================================================
// Help Scout Client Implementation
// =============================================================================

class HelpScoutClientImpl implements HelpScoutClient {
  private credentials: TenantCredentials;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
  }

  // ===========================================================================
  // HTTP Request Helper
  // ===========================================================================

  private getAuthHeaders(): Record<string, string> {
    if (!this.credentials.accessToken) {
      throw new AuthenticationError(
        'No credentials provided. Include X-HelpScout-Access-Token header.'
      );
    }

    return {
      Authorization: `Bearer ${this.credentials.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...(options.headers || {}),
      },
    });

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError('Rate limit exceeded', retryAfter ? parseInt(retryAfter, 10) : 60);
    }

    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your access token.');
    }

    // Handle 301 redirect (merged conversations)
    if (response.status === 301) {
      const location = response.headers.get('Location');
      throw new HelpScoutApiError(
        `Resource has been moved. New location: ${location}`,
        301,
        'MOVED_PERMANENTLY'
      );
    }

    // Handle not found
    if (response.status === 404) {
      throw new NotFoundError('Resource', endpoint);
    }

    // Handle other errors
    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.message || errorJson.error || message;
      } catch {
        // Use default message
      }
      throw new HelpScoutApiError(message, response.status);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    // Handle 201 Created - return location header info
    if (response.status === 201) {
      const location = response.headers.get('Location');
      const resourceId = response.headers.get('Resource-ID');
      return {
        id: resourceId ? parseInt(resourceId, 10) : undefined,
        location,
      } as T;
    }

    return response.json() as Promise<T>;
  }

  private mapPageInfo(page: PageInfo): { hasMore: boolean; nextPage?: number; total: number } {
    const hasMore = page.number + 1 < page.totalPages;
    return {
      hasMore,
      nextPage: hasMore ? page.number + 2 : undefined, // API uses 0-indexed, we return 1-indexed
      total: page.totalElements,
    };
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      await this.request<{ _embedded: { users: User[] } }>('/users?page=1');
      return { connected: true, message: 'Successfully connected to Help Scout' };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Conversations
  // ===========================================================================

  async listConversations(params?: ConversationListParams): Promise<PaginatedResponse<Conversation>> {
    const queryParams = new URLSearchParams();
    if (params?.mailbox) queryParams.set('mailbox', String(params.mailbox));
    if (params?.folder) queryParams.set('folder', String(params.folder));
    if (params?.status) queryParams.set('status', params.status);
    if (params?.tag) queryParams.set('tag', params.tag);
    if (params?.assignedTo) queryParams.set('assigned_to', String(params.assignedTo));
    if (params?.modifiedSince) queryParams.set('modifiedSince', params.modifiedSince);
    if (params?.number) queryParams.set('number', String(params.number));
    if (params?.sortField) queryParams.set('sortField', params.sortField);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);
    if (params?.query) queryParams.set('query', params.query);
    if (params?.customFieldsByIds) queryParams.set('customFieldsByIds', params.customFieldsByIds);
    if (params?.page) queryParams.set('page', String(params.page));

    const data = await this.request<{
      _embedded: { conversations: Conversation[] };
      page: PageInfo;
    }>(`/conversations?${queryParams}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.conversations || [],
      count: data._embedded?.conversations?.length || 0,
      ...pageInfo,
    };
  }

  async getConversation(id: number, embed?: string): Promise<ConversationDetail> {
    const params = embed ? `?embed=${embed}` : '?embed=threads';
    const data = await this.request<Conversation & { _embedded?: { threads: Thread[] } }>(
      `/conversations/${id}${params}`
    );

    return {
      ...data,
      threads: data._embedded?.threads || [],
    };
  }

  async createConversation(input: ConversationCreateInput): Promise<{ id: number; location: string }> {
    return this.request<{ id: number; location: string }>('/conversations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateConversation(id: number, operations: ConversationUpdateOperation[]): Promise<void> {
    await this.request(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(operations),
    });
  }

  async deleteConversation(id: number): Promise<void> {
    await this.request(`/conversations/${id}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Threads
  // ===========================================================================

  async listThreads(conversationId: number, page?: number): Promise<PaginatedResponse<Thread>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { threads: Thread[] };
      page: PageInfo;
    }>(`/conversations/${conversationId}/threads${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.threads || [],
      count: data._embedded?.threads?.length || 0,
      ...pageInfo,
    };
  }

  async createReply(conversationId: number, input: ReplyInput): Promise<{ id: number }> {
    return this.request<{ id: number }>(`/conversations/${conversationId}/reply`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async createNote(conversationId: number, input: NoteInput): Promise<{ id: number }> {
    return this.request<{ id: number }>(`/conversations/${conversationId}/notes`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async createCustomerThread(conversationId: number, input: CustomerThreadInput): Promise<{ id: number }> {
    return this.request<{ id: number }>(`/conversations/${conversationId}/customer`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  // ===========================================================================
  // Customers
  // ===========================================================================

  async listCustomers(params?: CustomerListParams): Promise<PaginatedResponse<Customer>> {
    const queryParams = new URLSearchParams();
    if (params?.mailbox) queryParams.set('mailbox', String(params.mailbox));
    if (params?.firstName) queryParams.set('firstName', params.firstName);
    if (params?.lastName) queryParams.set('lastName', params.lastName);
    if (params?.email) queryParams.set('email', params.email);
    if (params?.modifiedSince) queryParams.set('modifiedSince', params.modifiedSince);
    if (params?.sortField) queryParams.set('sortField', params.sortField);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);
    if (params?.query) queryParams.set('query', params.query);
    if (params?.page) queryParams.set('page', String(params.page));

    const data = await this.request<{
      _embedded: { customers: Customer[] };
      page: PageInfo;
    }>(`/customers?${queryParams}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.customers || [],
      count: data._embedded?.customers?.length || 0,
      ...pageInfo,
    };
  }

  async getCustomer(id: number): Promise<CustomerDetail> {
    const data = await this.request<
      Customer & {
        _embedded?: {
          emails?: Array<{ id: number; value: string; type: string }>;
          phones?: Array<{ id: number; value: string; type: string }>;
          chats?: Array<{ id: number; value: string; type: string }>;
          social_profiles?: Array<{ id: number; value: string; type: string }>;
          websites?: Array<{ id: number; value: string }>;
          address?: { city?: string; state?: string; postalCode?: string; country?: string; lines?: string[] };
          properties?: Array<{ slug: string; name: string; value: string; type: string }>;
        };
      }
    >(`/customers/${id}`);

    return {
      ...data,
      emails: (data._embedded?.emails || []) as CustomerDetail['emails'],
      phones: (data._embedded?.phones || []) as CustomerDetail['phones'],
      chats: (data._embedded?.chats || []) as CustomerDetail['chats'],
      socialProfiles: (data._embedded?.social_profiles || []) as CustomerDetail['socialProfiles'],
      websites: (data._embedded?.websites || []) as CustomerDetail['websites'],
      address: data._embedded?.address,
      properties: data._embedded?.properties,
    };
  }

  async createCustomer(input: CustomerCreateInput): Promise<{ id: number; location: string }> {
    return this.request<{ id: number; location: string }>('/customers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateCustomer(id: number, operations: CustomerUpdateOperation[]): Promise<void> {
    await this.request(`/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(operations),
    });
  }

  async deleteCustomer(id: number): Promise<void> {
    await this.request(`/customers/${id}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Mailboxes
  // ===========================================================================

  async listMailboxes(page?: number): Promise<PaginatedResponse<Mailbox>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { mailboxes: Mailbox[] };
      page: PageInfo;
    }>(`/mailboxes${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.mailboxes || [],
      count: data._embedded?.mailboxes?.length || 0,
      ...pageInfo,
    };
  }

  async getMailbox(id: number): Promise<Mailbox> {
    return this.request<Mailbox>(`/mailboxes/${id}`);
  }

  async listMailboxFolders(mailboxId: number, page?: number): Promise<PaginatedResponse<MailboxFolder>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { folders: MailboxFolder[] };
      page: PageInfo;
    }>(`/mailboxes/${mailboxId}/folders${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.folders || [],
      count: data._embedded?.folders?.length || 0,
      ...pageInfo,
    };
  }

  async listMailboxFields(mailboxId: number, page?: number): Promise<PaginatedResponse<MailboxField>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { fields: MailboxField[] };
      page: PageInfo;
    }>(`/mailboxes/${mailboxId}/fields${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.fields || [],
      count: data._embedded?.fields?.length || 0,
      ...pageInfo,
    };
  }

  // ===========================================================================
  // Users
  // ===========================================================================

  async listUsers(params?: UserListParams): Promise<PaginatedResponse<User>> {
    const queryParams = new URLSearchParams();
    if (params?.email) queryParams.set('email', params.email);
    if (params?.mailbox) queryParams.set('mailbox', String(params.mailbox));
    if (params?.page) queryParams.set('page', String(params.page));

    const queryString = queryParams.toString();
    const data = await this.request<{
      _embedded: { users: User[] };
      page: PageInfo;
    }>(`/users${queryString ? `?${queryString}` : ''}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.users || [],
      count: data._embedded?.users?.length || 0,
      ...pageInfo,
    };
  }

  async getUser(id: number): Promise<User> {
    return this.request<User>(`/users/${id}`);
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/users/me');
  }

  // ===========================================================================
  // Tags
  // ===========================================================================

  async listTags(page?: number): Promise<PaginatedResponse<Tag>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { tags: Tag[] };
      page: PageInfo;
    }>(`/tags${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.tags || [],
      count: data._embedded?.tags?.length || 0,
      ...pageInfo,
    };
  }

  // ===========================================================================
  // Workflows
  // ===========================================================================

  async listWorkflows(params?: WorkflowListParams): Promise<PaginatedResponse<Workflow>> {
    const queryParams = new URLSearchParams();
    if (params?.mailboxId) queryParams.set('mailboxId', String(params.mailboxId));
    if (params?.type) queryParams.set('type', params.type);
    if (params?.page) queryParams.set('page', String(params.page));

    const queryString = queryParams.toString();
    const data = await this.request<{
      _embedded: { workflows: Workflow[] };
      page: PageInfo;
    }>(`/workflows${queryString ? `?${queryString}` : ''}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.workflows || [],
      count: data._embedded?.workflows?.length || 0,
      ...pageInfo,
    };
  }

  async runWorkflow(workflowId: number, conversationIds: number[]): Promise<void> {
    await this.request(`/workflows/${workflowId}/run`, {
      method: 'POST',
      body: JSON.stringify({ conversationIds }),
    });
  }

  async updateWorkflowStatus(workflowId: number, status: 'active' | 'inactive'): Promise<void> {
    await this.request(`/workflows/${workflowId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // ===========================================================================
  // Webhooks
  // ===========================================================================

  async listWebhooks(page?: number): Promise<PaginatedResponse<Webhook>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { webhooks: Webhook[] };
      page: PageInfo;
    }>(`/webhooks${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.webhooks || [],
      count: data._embedded?.webhooks?.length || 0,
      ...pageInfo,
    };
  }

  async getWebhook(id: number): Promise<Webhook> {
    return this.request<Webhook>(`/webhooks/${id}`);
  }

  async createWebhook(input: WebhookCreateInput): Promise<{ id: number; location: string }> {
    return this.request<{ id: number; location: string }>('/webhooks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateWebhook(id: number, input: WebhookUpdateInput): Promise<void> {
    await this.request(`/webhooks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteWebhook(id: number): Promise<void> {
    await this.request(`/webhooks/${id}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Teams
  // ===========================================================================

  async listTeams(page?: number): Promise<PaginatedResponse<Team>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { teams: Team[] };
      page: PageInfo;
    }>(`/teams${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.teams || [],
      count: data._embedded?.teams?.length || 0,
      ...pageInfo,
    };
  }

  async listTeamMembers(teamId: number, page?: number): Promise<PaginatedResponse<User>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { users: User[] };
      page: PageInfo;
    }>(`/teams/${teamId}/members${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.users || [],
      count: data._embedded?.users?.length || 0,
      ...pageInfo,
    };
  }

  // ===========================================================================
  // Saved Replies
  // ===========================================================================

  async listSavedReplies(mailboxId: number, page?: number): Promise<PaginatedResponse<SavedReply>> {
    const params = page ? `?page=${page}` : '';
    const data = await this.request<{
      _embedded: { savedReplies: SavedReply[] };
      page: PageInfo;
    }>(`/mailboxes/${mailboxId}/saved-replies${params}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.savedReplies || [],
      count: data._embedded?.savedReplies?.length || 0,
      ...pageInfo,
    };
  }

  async getSavedReply(mailboxId: number, savedReplyId: number): Promise<SavedReply> {
    return this.request<SavedReply>(`/mailboxes/${mailboxId}/saved-replies/${savedReplyId}`);
  }

  async createSavedReply(
    mailboxId: number,
    input: SavedReplyCreateInput
  ): Promise<{ id: number; location: string }> {
    return this.request<{ id: number; location: string }>(
      `/mailboxes/${mailboxId}/saved-replies`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  }

  async updateSavedReply(
    mailboxId: number,
    savedReplyId: number,
    input: SavedReplyCreateInput
  ): Promise<void> {
    await this.request(`/mailboxes/${mailboxId}/saved-replies/${savedReplyId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteSavedReply(mailboxId: number, savedReplyId: number): Promise<void> {
    await this.request(`/mailboxes/${mailboxId}/saved-replies/${savedReplyId}`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Ratings
  // ===========================================================================

  async listRatings(params: RatingListParams): Promise<PaginatedResponse<Rating>> {
    const queryParams = new URLSearchParams();
    queryParams.set('start', params.start);
    queryParams.set('end', params.end);
    if (params.mailbox) queryParams.set('mailbox', String(params.mailbox));
    if (params.rating) queryParams.set('rating', params.rating);
    if (params.sortField) queryParams.set('sortField', params.sortField);
    if (params.sortOrder) queryParams.set('sortOrder', params.sortOrder);
    if (params.page) queryParams.set('page', String(params.page));

    const data = await this.request<{
      _embedded: { ratings: Rating[] };
      page: PageInfo;
    }>(`/ratings?${queryParams}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.ratings || [],
      count: data._embedded?.ratings?.length || 0,
      ...pageInfo,
    };
  }

  // ===========================================================================
  // Organizations
  // ===========================================================================

  async listOrganizations(params?: OrganizationListParams): Promise<PaginatedResponse<Organization>> {
    const queryParams = new URLSearchParams();
    if (params?.sort) queryParams.set('sort', params.sort);
    if (params?.page) queryParams.set('page', String(params.page));

    const queryString = queryParams.toString();
    const data = await this.request<{
      _embedded: { organizations: Organization[] };
      page: PageInfo;
    }>(`/organizations${queryString ? `?${queryString}` : ''}`);

    const pageInfo = this.mapPageInfo(data.page);
    return {
      items: data._embedded?.organizations || [],
      count: data._embedded?.organizations?.length || 0,
      ...pageInfo,
    };
  }

  async getOrganization(id: number): Promise<Organization> {
    return this.request<Organization>(`/organizations/${id}`);
  }

  async createOrganization(input: OrganizationCreateInput): Promise<{ id: number; location: string }> {
    return this.request<{ id: number; location: string }>('/organizations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateOrganization(id: number, input: OrganizationUpdateInput): Promise<void> {
    await this.request(`/organizations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteOrganization(id: number): Promise<void> {
    await this.request(`/organizations/${id}`, {
      method: 'DELETE',
    });
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a Help Scout client instance with tenant-specific credentials.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createHelpScoutClient(credentials: TenantCredentials): HelpScoutClient {
  return new HelpScoutClientImpl(credentials);
}
