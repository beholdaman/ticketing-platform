import algosdk from "algosdk"
import { TicketingPlatformClient } from "../smart_contracts/artifacts/ticketing_platform/TicketingPlatformClient"
import { AlgorandClient } from "@algorandfoundation/algokit-utils"

export interface ClientContext {
    sender: algosdk.Account
    client: TicketingPlatformClient
    algod: algosdk.Algodv2
    appId: number
}

export function getClientContext(sender: algosdk.Account, appId: number): ClientContext {
    const senderWithSigner = {
        ...sender,
        signer: algosdk.makeBasicAccountTransactionSigner(sender),
    }

    const algodConfig = {
        token: process.env.ALGOD_TOKEN || "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        server: process.env.ALGOD_URL || "http://localhost",
        port: process.env.ALGOD_PORT || "4001",
    };

    const algorand = AlgorandClient.fromConfig({ algodConfig });
    const algod = algorand.client.algod;
    algorand.account.setDefaultSigner(senderWithSigner.signer)
    
    const client = new TicketingPlatformClient({
        appId: BigInt(appId),
        defaultSender: senderWithSigner.addr,
        algorand,
    });

    return { sender: senderWithSigner, client, algod, appId };
}