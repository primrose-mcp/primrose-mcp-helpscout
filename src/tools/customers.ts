/**
 * Customer Tools
 *
 * MCP tools for Help Scout customer management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all customer-related tools
 */
export function registerCustomerTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Customers
  // ===========================================================================
  server.tool(
    'helpscout_list_customers',
    `List customers from Help Scout with filtering and pagination.

Args:
  - mailbox: Filter by mailbox ID
  - firstName: Filter by first name
  - lastName: Filter by last name
  - email: Filter by exact email match
  - modifiedSince: ISO 8601 date to filter by modification date
  - sortField: Sort by field (createdAt, firstName, lastName, modifiedAt)
  - sortOrder: Sort direction (asc, desc)
  - query: Advanced search query
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      mailbox: z.number().optional().describe('Filter by mailbox ID'),
      firstName: z.string().optional().describe('Filter by first name'),
      lastName: z.string().optional().describe('Filter by last name'),
      email: z.string().email().optional().describe('Filter by exact email'),
      modifiedSince: z.string().optional().describe('ISO 8601 date'),
      sortField: z
        .enum(['createdAt', 'firstName', 'lastName', 'modifiedAt'])
        .optional()
        .describe('Sort field'),
      sortOrder: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      query: z.string().optional().describe('Advanced search query'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listCustomers(params);
        return formatResponse(result, format, 'customers');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Customer
  // ===========================================================================
  server.tool(
    'helpscout_get_customer',
    `Get a single customer by ID with all details.

Args:
  - customerId: The customer ID
  - format: Response format (json or markdown)

Returns the customer with emails, phones, addresses, social profiles, etc.`,
    {
      customerId: z.number().describe('Customer ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ customerId, format }) => {
      try {
        const customer = await client.getCustomer(customerId);
        return formatResponse(customer, format, 'customer');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Customer
  // ===========================================================================
  server.tool(
    'helpscout_create_customer',
    `Create a new customer in Help Scout.

Args:
  - email: Primary email address (required)
  - emailType: Email type (home, work, other)
  - firstName: First name
  - lastName: Last name
  - phone: Phone number
  - phoneType: Phone type (home, work, mobile, fax, pager, other)
  - jobTitle: Job title
  - organization: Organization/company name
  - organizationId: Link to existing organization
  - location: Location string
  - background: Background notes
  - gender: Gender (male, female, unknown)

Returns the created customer ID.`,
    {
      email: z.string().email().describe('Primary email address'),
      emailType: z.enum(['home', 'work', 'other']).default('work').describe('Email type'),
      firstName: z.string().optional().describe('First name'),
      lastName: z.string().optional().describe('Last name'),
      phone: z.string().optional().describe('Phone number'),
      phoneType: z
        .enum(['home', 'work', 'mobile', 'fax', 'pager', 'other'])
        .optional()
        .describe('Phone type'),
      jobTitle: z.string().optional().describe('Job title'),
      organization: z.string().optional().describe('Organization name'),
      organizationId: z.number().optional().describe('Organization ID'),
      location: z.string().optional().describe('Location'),
      background: z.string().optional().describe('Background notes'),
      gender: z.enum(['male', 'female', 'unknown']).optional().describe('Gender'),
    },
    async ({
      email,
      emailType,
      firstName,
      lastName,
      phone,
      phoneType,
      jobTitle,
      organization,
      organizationId,
      location,
      background,
      gender,
    }) => {
      try {
        const result = await client.createCustomer({
          firstName,
          lastName,
          jobTitle,
          organization,
          organizationId,
          location,
          background,
          gender,
          emails: [{ value: email, type: emailType }],
          phones: phone ? [{ value: phone, type: phoneType || 'work' }] : undefined,
        });

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: 'Customer created',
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
  // Update Customer
  // ===========================================================================
  server.tool(
    'helpscout_update_customer',
    `Update a customer's properties using JSON Patch operations.

Common operations:
  - Update first name: op=replace, path=/firstName, value=NewName
  - Update last name: op=replace, path=/lastName, value=NewName
  - Update job title: op=replace, path=/jobTitle, value=NewTitle
  - Add email: op=add, path=/emails, value={"type":"work","value":"new@example.com"}
  - Remove specific email: op=remove, path=/emails/123 (use email ID)

Args:
  - customerId: The customer ID
  - op: Operation type (add, replace, remove)
  - path: Field path to update
  - value: New value (JSON string for complex values)`,
    {
      customerId: z.number().describe('Customer ID'),
      op: z.enum(['add', 'replace', 'remove']).describe('Operation type'),
      path: z.string().describe('Field path'),
      value: z.string().optional().describe('New value (JSON for complex values)'),
    },
    async ({ customerId, op, path, value }) => {
      try {
        let parsedValue: unknown = value;
        if (value) {
          try {
            parsedValue = JSON.parse(value);
          } catch {
            // Keep as string if not valid JSON
          }
        }

        await client.updateCustomer(customerId, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ success: true, message: 'Customer updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Customer
  // ===========================================================================
  server.tool(
    'helpscout_delete_customer',
    `Delete a customer from Help Scout.

Args:
  - customerId: The customer ID to delete`,
    {
      customerId: z.number().describe('Customer ID'),
    },
    async ({ customerId }) => {
      try {
        await client.deleteCustomer(customerId);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Customer ${customerId} deleted`,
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
