declare module 'reconnecting-websocket' {
  interface Options {
    maxReconnectionDelay?: number;
    minReconnectionDelay?: number;
    reconnectionDelayGrowFactor?: number;
    maxRetries?: number;
    connectionTimeout?: number;
    debug?: boolean;
  }

  export default class ReconnectingWebSocket {
    constructor(url: string, protocols?: string | string[], options?: Options);

    readonly readyState: number;

    onopen: ((event: Event) => void) | null;
    onclose: ((event: CloseEvent) => void) | null;
    onmessage: ((event: MessageEvent) => void) | null;
    onerror: ((event: Event) => void) | null;

    send(data: string | ArrayBuffer | Blob): void;
    close(code?: number, reason?: string): void;

    static readonly CONNECTING: 0;
    static readonly OPEN: 1;
    static readonly CLOSING: 2;
    static readonly CLOSED: 3;
  }
}
