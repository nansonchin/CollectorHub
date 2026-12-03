export type ClientMessage = {
    id:string,
    senderId:string,
    senderName:string;
    type:"TEXT" | "CARD" | "TRADE_INVITE"
    body:string | null
    createdAt:string;
    card:{
        id:string;
        name:string;
        number:number
    }| null;
}