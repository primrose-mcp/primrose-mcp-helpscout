/**
 * Workflow Tools
 *
 * MCP tools for Help Scout workflow management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { HelpScoutClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all workflow-related tools
 */
export function registerWorkflowTools(server: McpServer, client: HelpScoutClient): void {
  // ===========================================================================
  // List Workflows
  // ===========================================================================
  server.tool(
    'helpscout_list_workflows',
    `List all workflows in Help Scout.

Args:
  - mailboxId: Filter by mailbox ID
  - type: Filter by workflow type (manual, automatic)
  - page: Page number (1-indexed)
  - format: Response format (json or markdown)`,
    {
      mailboxId: z.number().optional().describe('Filter by mailbox ID'),
      type: z.enum(['manual', 'automatic']).optional().describe('Filter by workflow type'),
      page: z.number().int().min(1).default(1).describe('Page number'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ format, ...params }) => {
      try {
        const result = await client.listWorkflows(params);
        return formatResponse(result, format, 'workflows');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Run Manual Workflow
  // ===========================================================================
  server.tool(
    'helpscout_run_workflow',
    `Run a manual workflow on one or more conversations.

Only manual workflows can be triggered via API.

Args:
  - workflowId: The workflow ID to run
  - conversationIds: Comma-separated list of conversation IDs`,
    {
      workflowId: z.number().describe('Workflow ID'),
      conversationIds: z.string().describe('Comma-separated conversation IDs'),
    },
    async ({ workflowId, conversationIds }) => {
      try {
        const ids = conversationIds.split(',').map((id) => parseInt(id.trim(), 10));
        await client.runWorkflow(workflowId, ids);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Workflow ${workflowId} executed on ${ids.length} conversation(s)`,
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
  // Update Workflow Status
  // ===========================================================================
  server.tool(
    'helpscout_update_workflow_status',
    `Activate or deactivate a workflow.

Args:
  - workflowId: The workflow ID
  - status: New status (active, inactive)`,
    {
      workflowId: z.number().describe('Workflow ID'),
      status: z.enum(['active', 'inactive']).describe('New status'),
    },
    async ({ workflowId, status }) => {
      try {
        await client.updateWorkflowStatus(workflowId, status);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                success: true,
                message: `Workflow ${workflowId} is now ${status}`,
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
