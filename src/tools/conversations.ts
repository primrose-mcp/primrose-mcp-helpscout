/**
 * Conversation Tools
 *
 * MCP tools for Help Scout conversation management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all conversation-related tools
 */
export function registerConversationTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Conversations
  // ===========================================================================
  server.tool(
    'helpscout_list_conversations',
    `List conversations from Help Scout with filtering and pagination.

Returns a paginated list of conversations. By default only active conversations are returned.

Args:
  - mailbox: Filter by mailbox ID
  - folder: Filter by folder ID
  - status: Filter by status (active, pending, closed, spam, open, all)
  - tag: Filter by tag name(s), comma-separated
  - assignedTo: Filter by assigned user ID
  - modifiedSince: ISO 8601 date to filter by modification date
  - sortField: Sort by field (createdAt, customerEmail, status, subject)
  - sortOrder: Sort direction (asc, desc)
  - query: Advanced search query
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      mailbox: z.number().optional().describe('Filter by mailbox ID'),
      folder: z.number().optional().describe('Filter by folder ID'),
      status: z
        .enum(['active', 'pending', 'closed', 'spam', 'open', 'all'])
        .optional()
        .describe('Filter by status'),
      tag: z.string().optional().describe('Filter by tag name(s), comma-separated'),
      assignedTo: z.number().optional().describe('Filter by assigned user ID'),
      modifiedSince: z.string().optional().describe('ISO 8601 date'),
      sortField: z
        .enum(['createdAt', 'customerEmail', 'status', 'subject'])
        .optional()
        .describe('Sort field'),
      sortOrder: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      query: z.string().optional().describe('Advanced search query'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listConversations(params);
        return formatResponse(result, format, 'conversations');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Conversation
  // ===========================================================================
  server.tool(
    'helpscout_get_conversation',
    `Get a single conversation by ID with its threads.

Args:
  - conversationId: The conversation ID
  - format: Response format (json or markdown)

Returns the conversation with all threads embedded.`,
    {
      conversationId: z.number().describe('Conversation ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ conversationId, format }) => {
      try {
        const conversation = await client.getConversation(conversationId, 'threads');
        return formatResponse(conversation, format, 'conversation');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Conversation
  // ===========================================================================
  server.tool(
    'helpscout_create_conversation',
    `Create a new conversation in Help Scout.

Args:
  - mailboxId: ID of the mailbox to create in (required)
  - subject: Conversation subject (required)
  - type: Conversation type - email, chat, or phone (required)
  - status: Initial status - active, pending, or closed (required)
  - customerEmail: Customer's email address (required)
  - customerFirstName: Customer's first name
  - customerLastName: Customer's last name
  - customerId: Existing customer ID (alternative to email)
  - text: Initial message text (required)
  - threadType: Type of initial thread - customer or reply
  - assignTo: User ID to assign the conversation to
  - tags: Comma-separated list of tags

Returns the created conversation ID and location.`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      subject: z.string().describe('Conversation subject'),
      type: z.enum(['email', 'chat', 'phone']).describe('Conversation type'),
      status: z.enum(['active', 'pending', 'closed']).describe('Initial status'),
      customerEmail: z.string().email().optional().describe('Customer email'),
      customerFirstName: z.string().optional().describe('Customer first name'),
      customerLastName: z.string().optional().describe('Customer last name'),
      customerId: z.number().optional().describe('Existing customer ID'),
      text: z.string().describe('Initial message text'),
      threadType: z.enum(['customer', 'reply']).default('customer').describe('Initial thread type'),
      assignTo: z.number().optional().describe('User ID to assign to'),
      tags: z.string().optional().describe('Comma-separated tags'),
    },
    async ({
      mailboxId,
      subject,
      type,
      status,
      customerEmail,
      customerFirstName,
      customerLastName,
      customerId,
      text,
      threadType,
      assignTo,
      tags,
    }) => {
      try {
        const customer: { id?: number; email?: string; firstName?: string; lastName?: string } = {};
        if (customerId) {
          customer.id = customerId;
        } else if (customerEmail) {
          customer.email = customerEmail;
          if (customerFirstName) customer.firstName = customerFirstName;
          if (customerLastName) customer.lastName = customerLastName;
        } else {
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ error: 'Either customerEmail or customerId is required' }),
              },
            ],
            isError: true,
          };
        }

        const result = await client.createConversation({
          mailboxId,
          subject,
          type,
          status,
          customer,
          threads: [{ type: threadType, text }],
          assignTo,
          tags: tags ? tags.split(',').map((t) => t.trim()) : undefined,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Conversation created',
                id: result.id,
                location: result.location,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Conversation
  // ===========================================================================
  server.tool(
    'helpscout_update_conversation',
    `Update a conversation's properties.

Supported operations:
  - Change subject: path=/subject, value=new subject
  - Change status: path=/status, value=active|pending|closed
  - Assign to user: path=/assignTo, value=user ID
  - Unassign: path=/assignTo (with op=remove)
  - Change mailbox: path=/mailboxId (with op=move), value=new mailbox ID
  - Change customer: path=/primaryCustomer.id, value=customer ID

Args:
  - conversationId: The conversation ID
  - op: Operation type (replace, remove, or move)
  - path: Field path to update
  - value: New value (not needed for remove)`,
    {
      conversationId: z.number().describe('Conversation ID'),
      op: z.enum(['replace', 'remove', 'move']).describe('Operation type'),
      path: z.string().describe('Field path'),
      value: z.union([z.string(), z.number(), z.boolean()]).optional().describe('New value'),
    },
    async ({ conversationId, op, path, value }) => {
      try {
        await client.updateConversation(conversationId, [{ op, path, value }]);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ success: true, message: 'Conversation updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Conversation
  // ===========================================================================
  server.tool(
    'helpscout_delete_conversation',
    `Delete a conversation.

Args:
  - conversationId: The conversation ID to delete`,
    {
      conversationId: z.number().describe('Conversation ID'),
    },
    async ({ conversationId }) => {
      try {
        await client.deleteConversation(conversationId);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Conversation ${conversationId} deleted`,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Threads
  // ===========================================================================
  server.tool(
    'helpscout_list_threads',
    `List all threads in a conversation.

Args:
  - conversationId: The conversation ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      conversationId: z.number().describe('Conversation ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ conversationId, page, format }) => {
      try {
        const result = await client.listThreads(conversationId, page);
        return formatResponse(result, format, 'threads');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Reply
  // ===========================================================================
  server.tool(
    'helpscout_create_reply',
    `Send a reply to a conversation.

Args:
  - conversationId: The conversation ID
  - customerId: The customer ID (required)
  - text: Reply text content (required)
  - draft: Create as draft instead of sending
  - status: Set conversation status after reply (active, pending, closed)
  - assignTo: Assign to user ID after reply`,
    {
      conversationId: z.number().describe('Conversation ID'),
      customerId: z.number().describe('Customer ID'),
      text: z.string().describe('Reply text'),
      draft: z.boolean().default(false).describe('Create as draft'),
      status: z.enum(['active', 'pending', 'closed']).optional().describe('New status'),
      assignTo: z.number().optional().describe('Assign to user ID'),
    },
    async ({ conversationId, customerId, text, draft, status, assignTo }) => {
      try {
        const result = await client.createReply(conversationId, {
          customer: { id: customerId },
          text,
          draft,
          status,
          assignTo,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: draft ? 'Draft reply created' : 'Reply sent',
                threadId: result.id,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Note
  // ===========================================================================
  server.tool(
    'helpscout_create_note',
    `Add an internal note to a conversation (not visible to customer).

Args:
  - conversationId: The conversation ID
  - text: Note text content (required)
  - status: Optionally change conversation status`,
    {
      conversationId: z.number().describe('Conversation ID'),
      text: z.string().describe('Note text'),
      status: z.enum(['active', 'pending', 'closed']).optional().describe('New status'),
    },
    async ({ conversationId, text, status }) => {
      try {
        const result = await client.createNote(conversationId, { text, status });
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Note added',
                threadId: result.id,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Customer Thread
  // ===========================================================================
  server.tool(
    'helpscout_create_customer_thread',
    `Add a customer message to a conversation (simulates customer reply).

Args:
  - conversationId: The conversation ID
  - text: Message text (required)
  - customerEmail: Customer email (or use customerId)
  - customerId: Customer ID (or use customerEmail)
  - imported: Mark as imported (won't trigger notifications)`,
    {
      conversationId: z.number().describe('Conversation ID'),
      text: z.string().describe('Message text'),
      customerEmail: z.string().email().optional().describe('Customer email'),
      customerId: z.number().optional().describe('Customer ID'),
      imported: z.boolean().default(false).describe('Mark as imported'),
    },
    async ({ conversationId, text, customerEmail, customerId, imported }) => {
      try {
        const customer: { id?: number; email?: string } = {};
        if (customerId) {
          customer.id = customerId;
        } else if (customerEmail) {
          customer.email = customerEmail;
        } else {
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ error: 'Either customerEmail or customerId is required' }),
              },
            ],
            isError: true,
          };
        }

        const result = await client.createCustomerThread(conversationId, {
          customer,
          text,
          imported,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Customer thread added',
                threadId: result.id,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
