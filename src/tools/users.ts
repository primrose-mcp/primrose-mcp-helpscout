/**
 * User Tools
 *
 * MCP tools for Help Scout user management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all user-related tools
 */
export function registerUserTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Users
  // ===========================================================================
  server.tool(
    'helpscout_list_users',
    `List all users in Help Scout.

Args:
  - email: Filter by exact email match
  - mailbox: Filter by mailbox ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)

Returns users including pending invitations.`,
    {
      email: z.string().email().optional().describe('Filter by exact email'),
      mailbox: z.number().optional().describe('Filter by mailbox ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listUsers(params);
        return formatResponse(result, format, 'users');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get User
  // ===========================================================================
  server.tool(
    'helpscout_get_user',
    `Get a single user by ID.

Args:
  - userId: The user ID
  - format: Response format (json or markdown)`,
    {
      userId: z.number().describe('User ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ userId, format }) => {
      try {
        const user = await client.getUser(userId);
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Current User
  // ===========================================================================
  server.tool(
    'helpscout_get_current_user',
    `Get the currently authenticated user.

Args:
  - format: Response format (json or markdown)`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const user = await client.getCurrentUser();
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
