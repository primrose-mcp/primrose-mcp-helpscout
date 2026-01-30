/**
 * Organization Tools
 *
 * MCP tools for Help Scout organization (company) management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all organization-related tools
 */
export function registerOrganizationTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Organizations
  // ===========================================================================
  server.tool(
    'helpscout_list_organizations',
    `List all organizations (companies) in Help Scout.

Args:
  - sort: Sort field and direction (e.g., "name,asc", "lastInteractionAt,desc")
         Available fields: name, customerCount, conversationCount, lastInteractionAt
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      sort: z
        .string()
        .optional()
        .describe('Sort field,direction (e.g., "name,asc")'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listOrganizations(params);
        return formatResponse(result, format, 'organizations');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Organization
  // ===========================================================================
  server.tool(
    'helpscout_get_organization',
    `Get a single organization by ID.

Args:
  - organizationId: The organization ID
  - format: Response format (json or markdown)`,
    {
      organizationId: z.number().describe('Organization ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ organizationId, format }) => {
      try {
        const organization = await client.getOrganization(organizationId);
        return formatResponse(organization, format, 'organization');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Organization
  // ===========================================================================
  server.tool(
    'helpscout_create_organization',
    `Create a new organization in Help Scout.

Args:
  - name: Organization name (required)
  - website: Website URL
  - description: Description text
  - location: Location string
  - logoUrl: Logo image URL
  - note: Internal notes
  - domains: Comma-separated list of domains
  - brandColor: Brand color hex code`,
    {
      name: z.string().describe('Organization name'),
      website: z.string().url().optional().describe('Website URL'),
      description: z.string().optional().describe('Description'),
      location: z.string().optional().describe('Location'),
      logoUrl: z.string().url().optional().describe('Logo URL'),
      note: z.string().optional().describe('Internal notes'),
      domains: z.string().optional().describe('Comma-separated domains'),
      brandColor: z.string().optional().describe('Brand color hex'),
    },
    async ({ name, website, description, location, logoUrl, note, domains, brandColor }) => {
      try {
        const result = await client.createOrganization({
          name,
          website,
          description,
          location,
          logoUrl,
          note,
          domains: domains ? domains.split(',').map((d) => d.trim()) : undefined,
          brandColor,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Organization created',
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
  // Update Organization
  // ===========================================================================
  server.tool(
    'helpscout_update_organization',
    `Update an existing organization.

Args:
  - organizationId: The organization ID
  - name: New organization name
  - website: New website URL
  - description: New description
  - location: New location
  - logoUrl: New logo URL
  - note: New internal notes
  - domains: New comma-separated domains
  - brandColor: New brand color hex`,
    {
      organizationId: z.number().describe('Organization ID'),
      name: z.string().optional().describe('Organization name'),
      website: z.string().url().optional().describe('Website URL'),
      description: z.string().optional().describe('Description'),
      location: z.string().optional().describe('Location'),
      logoUrl: z.string().url().optional().describe('Logo URL'),
      note: z.string().optional().describe('Internal notes'),
      domains: z.string().optional().describe('Comma-separated domains'),
      brandColor: z.string().optional().describe('Brand color hex'),
    },
    async ({
      organizationId,
      name,
      website,
      description,
      location,
      logoUrl,
      note,
      domains,
      brandColor,
    }) => {
      try {
        await client.updateOrganization(organizationId, {
          name,
          website,
          description,
          location,
          logoUrl,
          note,
          domains: domains ? domains.split(',').map((d) => d.trim()) : undefined,
          brandColor,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ success: true, message: 'Organization updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Organization
  // ===========================================================================
  server.tool(
    'helpscout_delete_organization',
    `Delete an organization from Help Scout.

Args:
  - organizationId: The organization ID to delete`,
    {
      organizationId: z.number().describe('Organization ID'),
    },
    async ({ organizationId }) => {
      try {
        await client.deleteOrganization(organizationId);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Organization ${organizationId} deleted`,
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
