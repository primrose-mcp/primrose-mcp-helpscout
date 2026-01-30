/**
 * Webhook Tools
 *
 * MCP tools for Help Scout webhook management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all webhook-related tools
 */
export function registerWebhookTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Webhooks
  // ===========================================================================
  server.tool(
    'helpscout_list_webhooks',
    `List all webhooks in Help Scout.

Args:
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ page, format }) => {
      try {
        const result = await client.listWebhooks(page);
        return formatResponse(result, format, 'webhooks');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Webhook
  // ===========================================================================
  server.tool(
    'helpscout_get_webhook',
    `Get a single webhook by ID.

Args:
  - webhookId: The webhook ID
  - format: Response format (json or markdown)`,
    {
      webhookId: z.number().describe('Webhook ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ webhookId, format }) => {
      try {
        const webhook = await client.getWebhook(webhookId);
        return formatResponse(webhook, format, 'webhook');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Webhook
  // ===========================================================================
  server.tool(
    'helpscout_create_webhook',
    `Create a new webhook in Help Scout.

Common events:
  - convo.assigned, convo.created, convo.deleted, convo.merged, convo.moved
  - convo.status, convo.tags, convo.customer.reply.created
  - customer.created, customer.updated
  - satisfaction.ratings

Args:
  - url: Endpoint URL to receive webhook notifications (required)
  - events: Comma-separated list of event types to subscribe to (required)
  - secret: Secret key for signature verification, max 40 chars (required)
  - label: Descriptive label for the webhook
  - notification: If true, only sends URL (no payload)
  - mailboxIds: Comma-separated mailbox IDs to scope webhook (omit for all)`,
    {
      url: z.string().url().describe('Webhook endpoint URL'),
      events: z.string().describe('Comma-separated event types'),
      secret: z.string().max(40).describe('Secret for signature verification'),
      label: z.string().optional().describe('Webhook label'),
      notification: z.boolean().default(false).describe('Notification-only mode'),
      mailboxIds: z.string().optional().describe('Comma-separated mailbox IDs'),
    },
    async ({ url, events, secret, label, notification, mailboxIds }) => {
      try {
        const result = await client.createWebhook({
          url,
          events: events.split(',').map((e) => e.trim()),
          secret,
          label,
          notification,
          mailboxIds: mailboxIds
            ? mailboxIds.split(',').map((id) => parseInt(id.trim(), 10))
            : undefined,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Webhook created',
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
  // Update Webhook
  // ===========================================================================
  server.tool(
    'helpscout_update_webhook',
    `Update an existing webhook.

Args:
  - webhookId: The webhook ID
  - url: New endpoint URL
  - events: New comma-separated event types
  - secret: New secret key
  - label: New label
  - state: Enable or disable (enabled, disabled)
  - notification: Notification-only mode
  - mailboxIds: Comma-separated mailbox IDs`,
    {
      webhookId: z.number().describe('Webhook ID'),
      url: z.string().url().optional().describe('Webhook endpoint URL'),
      events: z.string().optional().describe('Comma-separated event types'),
      secret: z.string().max(40).optional().describe('Secret for verification'),
      label: z.string().optional().describe('Webhook label'),
      state: z.enum(['enabled', 'disabled']).optional().describe('Webhook state'),
      notification: z.boolean().optional().describe('Notification-only mode'),
      mailboxIds: z.string().optional().describe('Comma-separated mailbox IDs'),
    },
    async ({ webhookId, url, events, secret, label, state, notification, mailboxIds }) => {
      try {
        await client.updateWebhook(webhookId, {
          url,
          events: events ? events.split(',').map((e) => e.trim()) : undefined,
          secret,
          label,
          state,
          notification,
          mailboxIds: mailboxIds
            ? mailboxIds.split(',').map((id) => parseInt(id.trim(), 10))
            : undefined,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ success: true, message: 'Webhook updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Webhook
  // ===========================================================================
  server.tool(
    'helpscout_delete_webhook',
    `Delete a webhook.

Args:
  - webhookId: The webhook ID to delete`,
    {
      webhookId: z.number().describe('Webhook ID'),
    },
    async ({ webhookId }) => {
      try {
        await client.deleteWebhook(webhookId);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Webhook ${webhookId} deleted`,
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
