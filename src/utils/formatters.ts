/**
 * Response Formatting Utilities
 *
 * Helpers for formatting tool responses in JSON or Markdown.
 */

import type {
  Conversation,
  Customer,
  Mailbox,
  PaginatedResponse,
  ResponseFormat,
  Tag,
  Thread,
  User,
  Webhook,
  Workflow,
} from '../types/entities.js';
import { HelpScoutApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 * Note: Index signature required for MCP SDK 1.25+ compatibility
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof HelpScoutApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PaginatedResponse<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as PaginatedResponse<unknown>).items)
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PaginatedResponse<unknown>, entityType: string): string {
  const lines: string[] = [];

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');

  if (data.total !== undefined) {
    lines.push(`**Total:** ${data.total} | **Showing:** ${data.count}`);
  } else {
    lines.push(`**Showing:** ${data.count}`);
  }

  if (data.hasMore) {
    lines.push(`**More available:** Yes (page: ${data.nextPage})`);
  }
  lines.push('');

  if (data.items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  // Format items based on entity type
  switch (entityType) {
    case 'conversations':
      lines.push(formatConversationsTable(data.items as Conversation[]));
      break;
    case 'customers':
      lines.push(formatCustomersTable(data.items as Customer[]));
      break;
    case 'mailboxes':
      lines.push(formatMailboxesTable(data.items as Mailbox[]));
      break;
    case 'users':
      lines.push(formatUsersTable(data.items as User[]));
      break;
    case 'tags':
      lines.push(formatTagsTable(data.items as Tag[]));
      break;
    case 'threads':
      lines.push(formatThreadsTable(data.items as Thread[]));
      break;
    case 'workflows':
      lines.push(formatWorkflowsTable(data.items as Workflow[]));
      break;
    case 'webhooks':
      lines.push(formatWebhooksTable(data.items as Webhook[]));
      break;
    default:
      lines.push(formatGenericTable(data.items));
  }

  return lines.join('\n');
}

/**
 * Format conversations as Markdown table
 */
function formatConversationsTable(conversations: Conversation[]): string {
  const lines: string[] = [];
  lines.push('| ID | Number | Subject | Status | Customer | Assignee |');
  lines.push('|---|---|---|---|---|---|');

  for (const conv of conversations) {
    const customer = conv.primaryCustomer?.email || '-';
    const assignee = conv.assignee ? `${conv.assignee.first} ${conv.assignee.last}` : '-';
    lines.push(
      `| ${conv.id} | ${conv.number} | ${truncate(conv.subject, 40)} | ${conv.status} | ${customer} | ${assignee} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format customers as Markdown table
 */
function formatCustomersTable(customers: Customer[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Email | Organization |');
  lines.push('|---|---|---|---|');

  for (const customer of customers) {
    const name = `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || '-';
    lines.push(
      `| ${customer.id} | ${name} | ${customer.email || '-'} | ${customer.organization || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format mailboxes as Markdown table
 */
function formatMailboxesTable(mailboxes: Mailbox[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Email | Slug |');
  lines.push('|---|---|---|---|');

  for (const mailbox of mailboxes) {
    lines.push(`| ${mailbox.id} | ${mailbox.name} | ${mailbox.email} | ${mailbox.slug} |`);
  }

  return lines.join('\n');
}

/**
 * Format users as Markdown table
 */
function formatUsersTable(users: User[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Email | Role |');
  lines.push('|---|---|---|---|');

  for (const user of users) {
    const name = `${user.firstName} ${user.lastName}`;
    lines.push(`| ${user.id} | ${name} | ${user.email} | ${user.role} |`);
  }

  return lines.join('\n');
}

/**
 * Format tags as Markdown table
 */
function formatTagsTable(tags: Tag[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Color | Conversations |');
  lines.push('|---|---|---|---|');

  for (const tag of tags) {
    lines.push(`| ${tag.id} | ${tag.name} | ${tag.color} | ${tag.ticketCount || '-'} |`);
  }

  return lines.join('\n');
}

/**
 * Format threads as Markdown table
 */
function formatThreadsTable(threads: Thread[]): string {
  const lines: string[] = [];
  lines.push('| ID | Type | Status | Created | Preview |');
  lines.push('|---|---|---|---|---|');

  for (const thread of threads) {
    const preview = truncate(stripHtml(thread.body || ''), 50);
    lines.push(
      `| ${thread.id} | ${thread.type} | ${thread.status} | ${thread.createdAt} | ${preview} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format workflows as Markdown table
 */
function formatWorkflowsTable(workflows: Workflow[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Type | Status |');
  lines.push('|---|---|---|---|');

  for (const workflow of workflows) {
    lines.push(`| ${workflow.id} | ${workflow.name} | ${workflow.type} | ${workflow.status} |`);
  }

  return lines.join('\n');
}

/**
 * Format webhooks as Markdown table
 */
function formatWebhooksTable(webhooks: Webhook[]): string {
  const lines: string[] = [];
  lines.push('| ID | Label | URL | State | Events |');
  lines.push('|---|---|---|---|---|');

  for (const webhook of webhooks) {
    const events = webhook.events.slice(0, 3).join(', ') + (webhook.events.length > 3 ? '...' : '');
    lines.push(
      `| ${webhook.id} | ${webhook.label || '-'} | ${truncate(webhook.url, 40)} | ${webhook.state} | ${events} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5); // Limit columns

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  return formatGenericTable(data);
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (camelCase to Title Case)
 */
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * Truncate a string to a maximum length
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Strip HTML tags from a string
 */
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}
