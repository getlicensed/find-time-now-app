import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';

interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
  absoluteBoundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  fills?: any[];
  strokes?: any[];
  effects?: any[];
  exportSettings?: any[];
}

interface FigmaFile {
  document: FigmaNode;
  components: Record<string, any>;
  styles: Record<string, any>;
}

class FigmaMCPServer {
  private server: Server;
  private figmaToken: string;
  private figmaFileId: string;

  constructor() {
    this.figmaToken = process.env.FIGMA_ACCESS_TOKEN || '';
    this.figmaFileId = process.env.FIGMA_FILE_ID || '';
    
    if (!this.figmaToken || !this.figmaFileId) {
      throw new Error('FIGMA_ACCESS_TOKEN and FIGMA_FILE_ID must be set in environment variables');
    }

    this.server = new Server({
      name: 'figma-mcp-server',
      version: '1.0.0',
      capabilities: {
        tools: {},
      },
    });

    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'get_figma_file',
            description: 'Get the complete Figma file structure',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'get_figma_frames',
            description: 'Get all frames (screens) from the Figma file',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'get_frame_details',
            description: 'Get detailed information about a specific frame',
            inputSchema: {
              type: 'object',
              properties: {
                frameId: {
                  type: 'string',
                  description: 'The ID of the frame to get details for',
                },
              },
              required: ['frameId'],
            },
          },
          {
            name: 'export_frame_image',
            description: 'Export a frame as an image',
            inputSchema: {
              type: 'object',
              properties: {
                frameId: {
                  type: 'string',
                  description: 'The ID of the frame to export',
                },
                format: {
                  type: 'string',
                  enum: ['png', 'jpg', 'svg'],
                  description: 'The format to export the image in',
                  default: 'png',
                },
                scale: {
                  type: 'number',
                  description: 'The scale factor for the export',
                  default: 1,
                },
              },
              required: ['frameId'],
            },
          },
          {
            name: 'get_design_tokens',
            description: 'Extract design tokens (colors, typography, spacing) from the Figma file',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        switch (request.params.name) {
          case 'get_figma_file':
            return await this.getFigmaFile();
          
          case 'get_figma_frames':
            return await this.getFigmaFrames();
          
          case 'get_frame_details':
            return await this.getFrameDetails(request.params.arguments?.frameId as string);
          
          case 'export_frame_image':
            return await this.exportFrameImage(
              request.params.arguments?.frameId as string,
              request.params.arguments?.format as string || 'png',
              request.params.arguments?.scale as number || 1
            );
          
          case 'get_design_tokens':
            return await this.getDesignTokens();
          
          default:
            throw new Error(`Unknown tool: ${request.params.name}`);
        }
      } catch (error) {
        console.error('Error in tool handler:', error);
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
        };
      }
    });
  }

  private async makeAPIRequest(endpoint: string) {
    const response = await axios.get(`https://api.figma.com/v1/${endpoint}`, {
      headers: {
        'X-Figma-Token': this.figmaToken,
      },
    });
    return response.data;
  }

  private async getFigmaFile() {
    const data = await this.makeAPIRequest(`files/${this.figmaFileId}`);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  private async getFigmaFrames() {
    const data = await this.makeAPIRequest(`files/${this.figmaFileId}`);
    const frames = this.extractFrames(data.document);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            frames: frames.map(frame => ({
              id: frame.id,
              name: frame.name,
              width: frame.absoluteBoundingBox?.width,
              height: frame.absoluteBoundingBox?.height,
            }))
          }, null, 2),
        },
      ],
    };
  }

  private extractFrames(node: FigmaNode): FigmaNode[] {
    const frames: FigmaNode[] = [];
    
    if (node.type === 'FRAME') {
      frames.push(node);
    }
    
    if (node.children) {
      for (const child of node.children) {
        frames.push(...this.extractFrames(child));
      }
    }
    
    return frames;
  }

  private async getFrameDetails(frameId: string) {
    const data = await this.makeAPIRequest(`files/${this.figmaFileId}/nodes?ids=${frameId}`);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  private async exportFrameImage(frameId: string, format: string, scale: number) {
    const data = await this.makeAPIRequest(
      `images/${this.figmaFileId}?ids=${frameId}&format=${format}&scale=${scale}`
    );
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            imageUrl: data.images[frameId],
            format,
            scale,
          }, null, 2),
        },
      ],
    };
  }

  private async getDesignTokens() {
    const data = await this.makeAPIRequest(`files/${this.figmaFileId}`);
    const tokens = this.extractDesignTokens(data);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(tokens, null, 2),
        },
      ],
    };
  }

  private extractDesignTokens(data: FigmaFile) {
    // Extract colors, typography, and other design tokens
    const tokens = {
      colors: new Set(),
      typography: new Set(),
      spacing: new Set(),
      borderRadius: new Set(),
    };

    // This is a simplified extraction - you can enhance this based on your needs
    const extractFromNode = (node: FigmaNode) => {
      if (node.fills) {
        node.fills.forEach((fill: any) => {
          if (fill.type === 'SOLID' && fill.color) {
            const { r, g, b, a = 1 } = fill.color;
            const hex = `#${Math.round(r * 255).toString(16).padStart(2, '0')}${Math.round(g * 255).toString(16).padStart(2, '0')}${Math.round(b * 255).toString(16).padStart(2, '0')}`;
            tokens.colors.add(a < 1 ? `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})` : hex);
          }
        });
      }

      if (node.children) {
        node.children.forEach(extractFromNode);
      }
    };

    extractFromNode(data.document);

    return {
      colors: Array.from(tokens.colors),
      typography: Array.from(tokens.typography),
      spacing: Array.from(tokens.spacing),
      borderRadius: Array.from(tokens.borderRadius),
    };
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Figma MCP server running on stdio');
  }
}

// Start the server
const server = new FigmaMCPServer();
server.start().catch(console.error);
