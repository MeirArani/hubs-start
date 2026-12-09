import { createServerFn } from '@tanstack/react-start';
import { createRoom } from './rooms.server';

export const tryCreateRoom = createServerFn({ method: 'POST' })
  .validator((data: { id: string }) => data)
  .handler(({ data }) => {
    return createRoom(data.id);
  });

const RoomIdLength = 6;
export const generateRoomName = () => {
  let id = '';
  for (let i = 0; i < RoomIdLength; i++) {
    const randIndex = Math.floor(Math.random() * validIdTokens.length);
    console.log(randIndex);
    id = id.concat(validIdTokens[randIndex]);
  }
  return id;
};

const validIdTokens = [
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'h',
  'i',
  'j',
  'k',
  'l',
  'm',
  'n',
  'o',
  'p',
  'q',
  'r',
  's',
  't',
  'u',
  'v',
  'w',
  'x',
  'y',
  'z',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
];
