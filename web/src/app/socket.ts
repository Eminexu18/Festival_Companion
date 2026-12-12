import { io } from 'socket.io-client'

export const SERVER_URL: string = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001'

export const socket = io(SERVER_URL, { reconnectionDelayMax: 5000 })