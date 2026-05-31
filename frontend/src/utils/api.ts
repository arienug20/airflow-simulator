const API_BASE = '/api';

export async function createSimulation(config: any): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) throw new Error(`Create failed: ${res.statusText}`);
  return res.json();
}

export async function stepSimulation(steps: number = 1): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/step?steps=${steps}`, { method: 'POST' });
  if (!res.ok) throw new Error(`Step failed: ${res.statusText}`);
  return res.json();
}

export async function getSimulationState(): Promise<any> {
  const res = await fetch(`${API_BASE}/simulation/state`);
  if (!res.ok) throw new Error(`Get state failed: ${res.statusText}`);
  return res.json();
}

export async function saveProject(name: string, config: any): Promise<any> {
  const res = await fetch(`${API_BASE}/file/save?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) throw new Error(`Save failed: ${res.statusText}`);
  return res.json();
}

export async function loadProject(name: string): Promise<any> {
  const res = await fetch(`${API_BASE}/file/load/${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error(`Load failed: ${res.statusText}`);
  return res.json();
}

export async function listProjects(): Promise<string[]> {
  const res = await fetch(`${API_BASE}/file/list`);
  if (!res.ok) throw new Error(`List failed: ${res.statusText}`);
  const data = await res.json();
  return data.files;
}

export async function uploadProject(file: File): Promise<any> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/file/upload`, { method: 'POST', body: formData });
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
  return res.json();
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export class SimulationWebSocket {
  private ws: WebSocket | null = null;
  private onMessage: (data: any) => void;
  private onError: (err: Event) => void;

  constructor(onMessage: (data: any) => void, onError: (err: Event) => void) {
    this.onMessage = onMessage;
    this.onError = onError;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws/simulation`;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => resolve();
      this.ws.onmessage = (event) => {
        try {
          this.onMessage(JSON.parse(event.data));
        } catch (e) {
          console.error('WS parse error', e);
        }
      };
      this.ws.onerror = (e) => {
        this.onError(e);
        reject(e);
      };
      this.ws.onclose = () => {
        this.ws = null;
      };
    });
  }

  start(stepsPerFrame: number = 10) {
    this.send({ action: 'start', steps: stepsPerFrame });
  }

  stop() {
    this.send({ action: 'stop' });
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  close() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}
