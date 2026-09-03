import { User } from "../models/User";

type UserUpdater = {
  update: (values: { last_active_at: Date }, options: { where: { id: number } }) => unknown;
};

export class PresenceService {
  private readonly connections = new Map<number, Set<string>>();
  private readonly generations = new Map<number, number>();

  constructor(private readonly users: UserUpdater = User) {}

  connect(userId: number, connectionId: string): { becameOnline: boolean; generation: number } {
    const id = Number(userId);
    const sockets = this.connections.get(id) ?? new Set<string>();
    if (sockets.has(connectionId)) {
      return { becameOnline: false, generation: this.generationOf(id) };
    }
    const becameOnline = sockets.size === 0;
    sockets.add(connectionId);
    this.connections.set(id, sockets);
    return { becameOnline, generation: this.bumpGeneration(id) };
  }

  disconnect(userId: number, connectionId: string): { wentOffline: boolean; generation: number } {
    const id = Number(userId);
    const sockets = this.connections.get(id);
    if (!sockets || !sockets.has(connectionId)) {
      return { wentOffline: false, generation: this.generationOf(id) };
    }
    sockets.delete(connectionId);
    const generation = this.bumpGeneration(id);
    if (sockets.size > 0) {
      return { wentOffline: false, generation };
    }
    this.connections.delete(id);
    return { wentOffline: true, generation };
  }

  isOnline(userId: number): boolean {
    return (this.connections.get(Number(userId))?.size ?? 0) >= 1;
  }

  generationOf(userId: number): number {
    return this.generations.get(Number(userId)) ?? 0;
  }

  stillOnlineAt(userId: number, _generation?: number): boolean {
    return this.isOnline(userId);
  }

  stillOfflineAt(userId: number, generation: number): boolean {
    return this.generationOf(userId) === Number(generation) && !this.isOnline(userId);
  }

  async persistLastActiveAtIfCurrent(userId: number, generation: number): Promise<Date | null> {
    const id = Number(userId);
    try {
      await Promise.resolve();
      if (this.isOnline(id)) return null;
      if (this.generationOf(id) !== Number(generation)) return null;
      const lastActiveAt = new Date();
      await this.users.update({ last_active_at: lastActiveAt }, { where: { id } });
      if (this.isOnline(id) || this.generationOf(id) !== Number(generation)) return null;
      return lastActiveAt;
    } catch (err) {
      console.error("PresenceService: failed to persist last_active_at", err);
      return null;
    }
  }

  onlineUserIds(): number[] {
    return [...this.connections.keys()].filter((id) => (this.connections.get(id)?.size ?? 0) >= 1);
  }

  private bumpGeneration(id: number): number {
    const next = this.generationOf(id) + 1;
    this.generations.set(id, next);
    return next;
  }
}
