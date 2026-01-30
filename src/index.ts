/**
 * Help Scout MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports stateless MCP with multi-tenant authentication.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (OAuth access tokens) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-HelpScout-Access-Token: OAuth 2.0 access token
 *
 * API Reference: https://developer.helpscout.com/mailbox-api/
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createHelpScoutClient } from './client.js';
import { registerConversationTools } from './tools/conversations.js';
import { registerCustomerTools } from './tools/customers.js';
import { registerMailboxTools } from './tools/mailboxes.js';
import { registerOrganizationTools } from './tools/organizations.js';
import { registerRatingTools } from './tools/ratings.js';
import { registerTagTools } from './tools/tags.js';
import { registerTeamTools } from './tools/teams.js';
import { registerUserTools } from './tools/users.js';
import { registerWebhookTools } from './tools/webhooks.js';
import { registerWorkflowTools } from './tools/workflows.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-helpscout';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode instead.
 */
export class HelpScoutMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-HelpScout-Access-Token header instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Create client with tenant-specific credentials
  const client = createHelpScoutClient(credentials);

  // Register all tool categories
  registerConversationTools(server, client);
  registerCustomerTools(server, client);
  registerMailboxTools(server, client);
  registerOrganizationTools(server, client);
  registerUserTools(server, client);
  registerTagTools(server, client);
  registerWebhookTools(server, client);
  registerWorkflowTools(server, client);
  registerTeamTools(server, client);
  registerRatingTools(server, client);

  // Test connection tool
  server.tool(
    'helpscout_test_connection',
    'Test the connection to the Help Scout API',
    {},
    async () => {
      try {
        const result = await client.testConnection();
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      // Parse tenant credentials from request headers
      const credentials = parseTenantCredentials(request);

      // Validate credentials are present
      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-HelpScout-Access-Token'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      // Create server with tenant-specific credentials
      const server = createStatelessServer(credentials);

      // Import and use createMcpHandler for streamable HTTP
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Help Scout MCP Server - Multi-tenant Mailbox API integration',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass tenant credentials via request headers',
          required_headers: {
            'X-HelpScout-Access-Token': 'OAuth 2.0 access token from Help Scout',
          },
        },
        tools: {
          conversations: [
            'helpscout_list_conversations',
            'helpscout_get_conversation',
            'helpscout_create_conversation',
            'helpscout_update_conversation',
            'helpscout_delete_conversation',
            'helpscout_list_threads',
            'helpscout_create_reply',
            'helpscout_create_note',
            'helpscout_create_customer_thread',
          ],
          customers: [
            'helpscout_list_customers',
            'helpscout_get_customer',
            'helpscout_create_customer',
            'helpscout_update_customer',
            'helpscout_delete_customer',
          ],
          mailboxes: [
            'helpscout_list_mailboxes',
            'helpscout_get_mailbox',
            'helpscout_list_mailbox_folders',
            'helpscout_list_mailbox_fields',
            'helpscout_list_saved_replies',
            'helpscout_get_saved_reply',
            'helpscout_create_saved_reply',
            'helpscout_update_saved_reply',
            'helpscout_delete_saved_reply',
          ],
          users: [
            'helpscout_list_users',
            'helpscout_get_user',
            'helpscout_get_current_user',
          ],
          tags: ['helpscout_list_tags'],
          webhooks: [
            'helpscout_list_webhooks',
            'helpscout_get_webhook',
            'helpscout_create_webhook',
            'helpscout_update_webhook',
            'helpscout_delete_webhook',
          ],
          workflows: [
            'helpscout_list_workflows',
            'helpscout_run_workflow',
            'helpscout_update_workflow_status',
          ],
          teams: [
            'helpscout_list_teams',
            'helpscout_list_team_members',
          ],
          organizations: [
            'helpscout_list_organizations',
            'helpscout_get_organization',
            'helpscout_create_organization',
            'helpscout_update_organization',
            'helpscout_delete_organization',
          ],
          ratings: ['helpscout_list_ratings'],
          connection: ['helpscout_test_connection'],
        },
        api_reference: 'https://developer.helpscout.com/mailbox-api/',
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
