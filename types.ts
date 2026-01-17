
export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  hourOffset: number; // 0 for current hour, 1 for next hour, etc.
}

export interface Song {
  id: number;
  title: string;
  artist: string;
}

export interface AIResponse {
  vibe: string;
  motivation: string;
}

// Fixed: Export missing Notification interface used in Notifications component
export interface Notification {
  id: string;
  type: 'success' | 'alert' | 'info';
  message: string;
  timestamp: number;
}
