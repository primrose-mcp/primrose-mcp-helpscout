/**
 * Tag Tools
 *
 * MCP tools for Help Scout tag management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all tag-related tools
 */
export function registerTagTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Tags
  // ===========================================================================
  server.tool(
    'helpscout_list_tags',
    `List all tags in Help Scout.

Tags are shared across all mailboxes and returned in alphabetical order.

Args:
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)

Returns tag details including name, color, and conversation count.`,
    {
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ page, format }) => {
      try {
        const result = await client.listTags(page);
        return formatResponse(result, format, 'tags');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
