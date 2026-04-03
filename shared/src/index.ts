export interface PlayerSummary {
  userId: string;
  nickname: string;
}

export interface RoomSeat {
  position: "east" | "south" | "west" | "north";
  player?: PlayerSummary;
  ready: boolean;
}

export interface RoomState {
  roomId: string;
  ownerUserId: string;
  seats: RoomSeat[];
}
