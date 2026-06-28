import { Command } from "commander";
import algosdk from "algosdk";
import { getClientContext } from "../context";

export function registerPurchaseCommands(program: Command) {
    const buyCommand = program.command("buy").description("Purchase operations");

    // Buy ticket
    buyCommand
        .command("ticket <assetId> <price> <owner>")
        .description("Buy a ticket from a listing")
        .option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async (assetId: string, price: string, owner: string, options: any) => {

            try {
                const assetIdNum = parseInt(assetId);
                const seller = owner;
                const priceNum = parseInt(price);

                const appId = parseInt(buyCommand.optsWithGlobals().app || options.app);
                if (isNaN(appId) || appId <= 0) throw new Error("Application ID is required; pass --app or set APP_ID");
           
                const mnemonic = buyCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");

                

                const sender = algosdk.mnemonicToSecretKey(mnemonic);
                const ctx = getClientContext(sender, appId);

                const payment = await ctx.client.algorand.createTransaction.payment({
                    amount: priceNum.microAlgos(),
                    sender: sender.addr,
                    receiver: seller,
                });

                // NCTI4IQL6J6A5C3GK5J2SI7ZWNO6X3B4AU2VK6KWL7VHZ3ROVRSGGI6QDU

               //hand limit enlist height expand aisle child river enforce mimic layer sweet kiwi include salute sugar lucky chef age cage acid update brave absent chair

                const result = await ctx.client.send.buy({
                    args: {
                        asset: assetIdNum,
                        buyPay: payment
                    },
                    sender: sender.addr,
                    extraFee: (3_000).microAlgos()
                })

                

                console.log("account ", sender.addr.toString(), 
                   "bought asset ", assetId.toString(), "from ", seller);
            
            } catch (error) {
                console.error("Error buying with assets:", error);
                process.exit(1);
            }
        });
     
}


/*LocalNet account 'DEPLOYER' doesn't yet exist; created account AQSFZ62IUAFMBYNKI373PKIIFRESSZNFRQS2QR7H4HUJ2252V2G5355QPU with keys stored in KMD and funding with 1000 ALGO
Idempotently deploying app "TicketingPlatform" from creator AQSFZ62IUAFMBYNKI373PKIIFRESSZNFRQS2QR7H4HUJ2252V2G5355QPU using 670 bytes of AVM bytecode and 4 bytes of AVM bytecode
App TicketingPlatform not found in apps created by AQSFZ62IUAFMBYNKI373PKIIFRESSZNFRQS2QR7H4HUJ2252V2G5355QPU; deploying app with version 1.0.
App created by AQSFZ62IUAFMBYNKI373PKIIFRESSZNFRQS2QR7H4HUJ2252V2G5355QPU with ID 1226 via transaction LCAXHTOZNLRBBIMBRUYVND2WYHJ7WZ3KXZ53M5QYALD3XMGICEKQ
Sending 1000000 µALGO from AQSFZ62IUAFMBYNKI373PKIIFRESSZNFRQS2QR7H4HUJ2252V2G5355QPU to 32VVJIV3RAS34OVWLODS54T5WQ4U54GQSROZ3NYPVC6BG5DEOB2GSPMOA4 via transaction 2J4GWDLRUELGUZ5D2KITDTS5TAP6RBZ4XB4GDLGNI247VH6DDWBQ
Deployed TicketingPlatform with app id 1226n
Deployer mnemonic: raw wagon biology crunch balance magnet author planet actual trip liberty alien such present injury large meat mushroom arrest hammer armor bridge alien able mountain
Application deployed successfully.
Creating a funded test account...
deployer address:  Address {
  publicKey: Uint8Array(32) [
      4,  36,  92, 251,  72, 160,  10, 192,
    225, 170,  70, 255, 183, 169,   8,  44,
     73,  41, 101, 165, 140,  37, 168,  71,
    231, 225, 232, 157, 107, 186, 174, 141
  ]
}
application address:  AppManager {
  _compilationResults: {},
  _algod: AlgodClient { c: HTTPClient { bc: [AlgoHttpClientWithRetry] } }
}
Seller account address: 43SMRQELMAN5DML2WGBX3PF6TEZB63NJWNI6G2RUWALSJ5V7Q2RIBHLYW4
Seller account mnemonic: fatigue shuffle income congress mean casino supreme brown doctor tornado axis amateur detail rookie cinnamon tonight either void that eye rival behave kidney absorb enlist
Seller account funded with 1 ALGO
Created asset asset with 1 units and 0 decimals created by 43SMRQELMAN5DML2WGBX3PF6TEZB63NJWNI6G2RUWALSJ5V7Q2RIBHLYW4 with ID 1229 via transaction U5R5PW7TKLXEYOUHX5NMAVHK4GUE3W75GIXWN6CP2S427PFZOSCQ
created asset:  1229n
Opting in 43SMRQELMAN5DML2WGBX3PF6TEZB63NJWNI6G2RUWALSJ5V7Q2RIBHLYW4 to asset with ID 1229 via transaction L32V2MLIKBP3LWM3PIPBAFG6BDIZGBEM2DS2GR74CMZMLENFDO2A
43SMRQELMAN5DML2WGBX3PF6TEZB63NJWNI6G2RUWALSJ5V7Q2RIBHLYW4 opted in to 1229
Buyer account address: 65W2VYWCWEG6YG7BRDANMOV43JN3L5XDOG6G6CYAU52GPTMQLJQWLMBO5Y
Buyer account mnemonic: vocal seven what penalty coast giraffe expose orbit trend crumble next party truly luxury weasel deer maze planet path climb crucial cherry renew able produce
Buyer account funded with 1 ALGO*/