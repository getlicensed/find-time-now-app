"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/client/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/client/stdio.js");
const dotenv = __importStar(require("dotenv"));
// Load .env file into the client's process environment
dotenv.config();
async function main() {
    // The transport will spawn the server process for us
    const transport = new stdio_js_1.StdioClientTransport({
        command: 'node',
        // Use node's require flag to preload dotenv, then run the server script.
        // This ensures process.env is populated in the server process.
        args: ['-r', 'dotenv/config', 'dist/index.js'],
    });
    // The Client constructor needs client information
    const client = new index_js_1.Client({
        name: 'figma-client',
        version: '1.0.0',
    });
    await client.connect(transport);
    try {
        // Cast the response to our interface to get proper typing
        const response = (await client.callTool({
            name: 'get_figma_frames',
            arguments: {},
        }));
        if (response.content && response.content.length > 0 && response.content[0].type === 'text') {
            const framesData = JSON.parse(response.content[0].text);
            console.log('Figma Frames:');
            console.log(JSON.stringify(framesData, null, 2));
        }
        else {
            console.log('Unexpected response format from server:');
            console.log(JSON.stringify(response, null, 2));
        }
    }
    catch (error) {
        console.error('Error calling tool:', error);
    }
    finally {
        // The transport handles closing the connection.
        transport.close();
    }
}
main().catch(console.error);
