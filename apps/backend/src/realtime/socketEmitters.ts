export function userRoom(userId: number): string {
  return `user:${Number(userId)}`;
}

export type RoomEmitter = {
  to(room: string): { emit(event: string, payload: unknown): void };
};

export function createSocketEmitters(io: RoomEmitter) {
  return {
    emitToUser(userId: number, event: string, payload: unknown) {
      io.to(userRoom(userId)).emit(event, payload);
    }
  };
}
