export interface StartUser {
  name: string;
}

export interface StartRoom {
  users: Array<StartUser>;
  roomId: string;
  roomName: string;
  hubName: string;
  creator_assignment_token: 'dummyToken';
  embed_token: string;
  status: 'ok';
  url: string;
}

export type StartRoomRelation = Record<string, StartRoom>;

const Rooms: StartRoomRelation = {};

export async function createRoom(id: string) {
  const newRoom: StartRoom = {
    roomId: id,
    users: [],
    roomName: 'dummyRoomName',
    hubName: 'dummyHubName',
    creator_assignment_token: 'dummyToken',
    embed_token: 'dummyToken',
    status: 'ok',
    url: `${import.meta.env.BASE_URL}:3000/${id}`,
  };

  // await matchMaker.createRoom('hubs_room', { roomId: id });
  Rooms[id] = newRoom;
  console.log(Rooms);
  return newRoom;
}
