import { User } from "../models/User";

type UserUpdater = {
  update: (values: { last_active_at: Date }, options: { where: { id: number } }) => unknown;
};

export class PresenceService {
  private readonly connections = new Map<number, Set<string>>();

  constructor(private readonly users: UserUpdater = User) {}

  connect(userId: number, connectionId: string): { becameOnline: boolean } {
    const id = Number(userId);
    const sockets = this.connections.get(id) ?? new Set<string>();
    const becameOnline = sockets.size === 0;
    sockets.add(connectionId);
    this.connections.set(id, sockets);
    return { becameOnline };
  }

  disconnect(userId: number, connectionId: string): { wentOffline: boolean } {
    const id = Number(userId);
    const sockets = this.connections.get(id);
    if (!sockets || !sockets.has(connectionId)) {
      return { wentOffline: false };
    }
    sockets.delete(connectionId);
    if (sockets.size > 0) {
      return { wentOffline: false };
    }
    this.connections.delete(id);
    void this.users.update({ last_active_at: new Date() }, { where: { id } });
    return { wentOffline: true };
  }

  isOnline(userId: number): boolean {
    return (this.connections.get(Number(userId))?.size ?? 0) >= 1;
  }

  onlineUserIds(): number[] {
    return [...this.connections.keys()].filter((id) => (this.connections.get(id)?.size ?? 0) >= 1);
  }
}
