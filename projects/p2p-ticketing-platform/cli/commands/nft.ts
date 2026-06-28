import { Command } from "commander";
import algosdk from "algosdk";
import { getClientContext } from "../context";
import { AlgorandClient } from "@algorandfoundation/algokit-utils/types/algorand-client";

export function registerNftCommands(program: Command) {
    const nftCommand = program.command("nft").description("NFT operations");
    const MAX_ASSET_NAME_BYTES = 32;
    const MAX_ASSET_URL_BYTES = 96;


    nftCommand
        .command("mint <name> <link>")
        .description("Mint a new NFT ticket")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async function (this: Command, name: string, link: string, options: any) {

        const algorand = AlgorandClient.fromEnvironment();
                   
        const mnemonic = nftCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
        if (!mnemonic) throw new Error("MNEMONIC required");
                   

        const sender = algosdk.mnemonicToSecretKey(mnemonic);


        const asset = await algorand.send.assetCreate({
                sender: sender.addr,
                assetName: 'asset',
                url: link,
                total: BigInt(1),
                decimals: 0,
                manager: sender.addr,
                reserve: sender.addr,
                freeze: sender.addr,
                clawback: sender.addr
            }
        )

        console.log(`Minting NFT: ${name}`);
        console.log(`Link: ${link}`);
        console.log("Asset ID: ", asset.assetId)

        

        });
}
