import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as dotenv from 'dotenv';

// Load .env file into the client's process environment
dotenv.config();

// Define a simple interface for the expected tool response
interface ToolResponse {
  content?: {
    type: string;
    text: string;
  }[];
}

async function main() {
  // The transport will spawn the server process for us
  const transport = new StdioClientTransport({
    command: 'node',
    // Use node's require flag to preload dotenv, then run the server script.
    // This ensures process.env is populated in the server process.
    args: ['-r', 'dotenv/config', 'dist/index.js'],
  });

  // The Client constructor needs client information
  const client = new Client({
    name: 'figma-client',
    version: '1.0.0',
  });

  await client.connect(transport);

  try {
    // Cast the response to our interface to get proper typing
    const response = (await client.callTool({
      name: 'get_figma_frames',
      arguments: {},
    })) as ToolResponse;

    if (response.content && response.content.length > 0 && response.content[0].type === 'text') {
        const framesData = JSON.parse(response.content[0].text);
        console.log('Figma Frames:');
        console.log(JSON.stringify(framesData, null, 2));
    } else {
        console.log('Unexpected response format from server:');
        console.log(JSON.stringify(response, null, 2));
    }

  } catch (error) {
    console.error('Error calling tool:', error);
  } finally {
    // The transport handles closing the connection.
    transport.close();
  }
}

main().catch(console.error);
