/**
 * Mailbox Tools
 *
 * MCP tools for Help Scout mailbox (inbox) management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all mailbox-related tools
 */
export function registerMailboxTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Mailboxes
  // ===========================================================================
  server.tool(
    'helpscout_list_mailboxes',
    `List all mailboxes (inboxes) in Help Scout.

Args:
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)

Returns mailbox details including ID, name, email, and slug.`,
    {
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ page, format }) => {
      try {
        const result = await client.listMailboxes(page);
        return formatResponse(result, format, 'mailboxes');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Mailbox
  // ===========================================================================
  server.tool(
    'helpscout_get_mailbox',
    `Get a single mailbox by ID.

Args:
  - mailboxId: The mailbox ID
  - format: Response format (json or markdown)`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ mailboxId, format }) => {
      try {
        const mailbox = await client.getMailbox(mailboxId);
        return formatResponse(mailbox, format, 'mailbox');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Mailbox Folders
  // ===========================================================================
  server.tool(
    'helpscout_list_mailbox_folders',
    `List all folders in a mailbox.

Args:
  - mailboxId: The mailbox ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)

Returns folder details including conversation counts.`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ mailboxId, page, format }) => {
      try {
        const result = await client.listMailboxFolders(mailboxId, page);
        return formatResponse(result, format, 'folders');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Mailbox Custom Fields
  // ===========================================================================
  server.tool(
    'helpscout_list_mailbox_fields',
    `List all custom fields configured for a mailbox.

Args:
  - mailboxId: The mailbox ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)

Returns custom field definitions including name, type, and options.`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ mailboxId, page, format }) => {
      try {
        const result = await client.listMailboxFields(mailboxId, page);
        return formatResponse(result, format, 'fields');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Saved Replies
  // ===========================================================================
  server.tool(
    'helpscout_list_saved_replies',
    `List all saved replies (canned responses) for a mailbox.

Args:
  - mailboxId: The mailbox ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ mailboxId, page, format }) => {
      try {
        const result = await client.listSavedReplies(mailboxId, page);
        return formatResponse(result, format, 'savedReplies');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Saved Reply
  // ===========================================================================
  server.tool(
    'helpscout_get_saved_reply',
    `Get a single saved reply by ID.

Args:
  - mailboxId: The mailbox ID
  - savedReplyId: The saved reply ID
  - format: Response format (json or markdown)`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      savedReplyId: z.number().describe('Saved reply ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ mailboxId, savedReplyId, format }) => {
      try {
        const savedReply = await client.getSavedReply(mailboxId, savedReplyId);
        return formatResponse(savedReply, format, 'savedReply');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Saved Reply
  // ===========================================================================
  server.tool(
    'helpscout_create_saved_reply',
    `Create a new saved reply (canned response) in a mailbox.

Args:
  - mailboxId: The mailbox ID
  - name: Name/title for the saved reply
  - text: The reply text content`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      name: z.string().describe('Saved reply name'),
      text: z.string().describe('Reply text content'),
    },
    async ({ mailboxId, name, text }) => {
      try {
        const result = await client.createSavedReply(mailboxId, { name, text });
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Saved reply created',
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
  // Update Saved Reply
  // ===========================================================================
  server.tool(
    'helpscout_update_saved_reply',
    `Update an existing saved reply.

Args:
  - mailboxId: The mailbox ID
  - savedReplyId: The saved reply ID
  - name: New name/title
  - text: New reply text content`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      savedReplyId: z.number().describe('Saved reply ID'),
      name: z.string().describe('Saved reply name'),
      text: z.string().describe('Reply text content'),
    },
    async ({ mailboxId, savedReplyId, name, text }) => {
      try {
        await client.updateSavedReply(mailboxId, savedReplyId, { name, text });
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ success: true, message: 'Saved reply updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Saved Reply
  // ===========================================================================
  server.tool(
    'helpscout_delete_saved_reply',
    `Delete a saved reply from a mailbox.

Args:
  - mailboxId: The mailbox ID
  - savedReplyId: The saved reply ID to delete`,
    {
      mailboxId: z.number().describe('Mailbox ID'),
      savedReplyId: z.number().describe('Saved reply ID'),
    },
    async ({ mailboxId, savedReplyId }) => {
      try {
        await client.deleteSavedReply(mailboxId, savedReplyId);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Saved reply ${savedReplyId} deleted`,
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
