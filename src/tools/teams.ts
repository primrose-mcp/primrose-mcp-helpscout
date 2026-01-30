/**
 * Team Tools
 *
 * MCP tools for Help Scout team management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all team-related tools
 */
export function registerTeamTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Teams
  // ===========================================================================
  server.tool(
    'helpscout_list_teams',
    `List all teams in Help Scout.

Args:
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ page, format }) => {
      try {
        const result = await client.listTeams(page);
        return formatResponse(result, format, 'teams');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Team Members
  // ===========================================================================
  server.tool(
    'helpscout_list_team_members',
    `List all members of a specific team.

Args:
  - teamId: The team ID
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      teamId: z.number().describe('Team ID'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamId, page, format }) => {
      try {
        const result = await client.listTeamMembers(teamId, page);
        return formatResponse(result, format, 'users');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
