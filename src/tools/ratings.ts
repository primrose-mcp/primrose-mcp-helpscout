/**
 * Rating Tools
 *
 * MCP tools for Help Scout customer satisfaction ratings.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all rating-related tools
 */
export function registerRatingTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Ratings
  // ===========================================================================
  server.tool(
    'helpscout_list_ratings',
    `List customer satisfaction ratings within a date range.

Args:
  - start: Start date in ISO 8601 format (required)
  - end: End date in ISO 8601 format (required)
  - mailbox: Filter by mailbox ID
  - rating: Filter by rating value (great, okay, bad)
  - sortField: Sort by field (rating, modifiedAt)
  - sortOrder: Sort direction (asc, desc)
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      start: z.string().describe('Start date (ISO 8601)'),
      end: z.string().describe('End date (ISO 8601)'),
      mailbox: z.number().optional().describe('Filter by mailbox ID'),
      rating: z.enum(['great', 'okay', 'bad']).optional().describe('Filter by rating'),
      sortField: z.enum(['rating', 'modifiedAt']).optional().describe('Sort field'),
      sortOrder: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listRatings(params);
        return formatResponse(result, format, 'ratings');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
