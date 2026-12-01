import { ClientMessage } from "../features/messages/messages.type";

export type RealtimeEvent = 
    |{type:"message.created";conversationId:string;message:ClientMessage}
    | { type: "disconnect"; reason: string };   