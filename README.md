# Help Scout MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/helpscout)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for integrating with the Help Scout customer support platform. This server enables AI assistants to manage conversations, customers, mailboxes, workflows, and more through Help Scout's API.

## Features

- **Conversation Management** - Create, update, and manage support conversations
- **Customer Management** - Access and manage customer profiles and data
- **Mailbox Operations** - Manage mailboxes and mailbox settings
- **User Management** - Access user information and assignments
- **Tag Management** - Organize conversations with tags
- **Webhook Management** - Configure and manage webhook subscriptions
- **Workflow Automation** - Manage automated workflows
- **Team Management** - Organize users into teams
- **Rating Management** - Access customer satisfaction ratings
- **Organization Management** - Manage organization settings

## Quick Start

The easiest way to get started is using the [Primrose SDK](https://github.com/primrose-ai/primrose-mcp):

```bash
npm install primrose-mcp
```

```typescript
import { PrimroseClient } from 'primrose-mcp';

const client = new PrimroseClient({
  service: 'helpscout',
  headers: {
    'X-HelpScout-Access-Token': 'your-access-token'
  }
});
```

## Manual Installation

```bash
# Clone and install
git clone https://github.com/primrose-ai/primrose-mcp-helpscout.git
cd primrose-mcp-helpscout
npm install

# Build
npm run build

# Run locally
npm run dev
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-HelpScout-Access-Token` | OAuth access token |

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `CHARACTER_LIMIT` | 50000 | Maximum response character limit |
| `DEFAULT_PAGE_SIZE` | 20 | Default pagination size |
| `MAX_PAGE_SIZE` | 100 | Maximum pagination size |

## Available Tools

### Conversation Tools
- Manage support conversations
- Create and reply to conversations
- Update conversation status and assignments
- Search and filter conversations

### Customer Tools
- Access customer profiles
- Create and update customer information
- Search for customers

### Mailbox Tools
- List and manage mailboxes
- Access mailbox settings and folders

### User Tools
- List and access user information
- Manage user assignments

### Tag Tools
- Create and manage tags
- Apply tags to conversations

### Webhook Tools
- Create webhook subscriptions
- Manage webhook configurations

### Workflow Tools
- Access automated workflows
- Manage workflow settings

### Team Tools
- Manage team organization
- Assign users to teams

### Rating Tools
- Access customer satisfaction ratings
- View rating statistics

### Organization Tools
- Manage organization settings
- Access organization information

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run linter
npm run lint

# Run type checking
npm run typecheck
```

## Related Resources

- [Primrose SDK Documentation](https://primrose.dev/docs)
- [Help Scout API Documentation](https://developer.helpscout.com/mailbox-api/)
- [Help Scout Developer Portal](https://developer.helpscout.com/)
- [Model Context Protocol](https://modelcontextprotocol.io/)

## License

MIT
