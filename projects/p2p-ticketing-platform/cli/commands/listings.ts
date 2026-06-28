import { Command } from "commander";
import algosdk, { Address } from "algosdk";
import { getClientContext } from "../context";
import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { AlgoAmount } from "@algorandfoundation/algokit-utils/types/amount";
import { execSync } from "child_process";
import * as path from "path";
import { ac } from "vitest/dist/chunks/reporters.nr4dxCkA";

//implementare transazioni composte.
//con createTransaction, non send

export function registerListingCommands(program: Command) {
    const listingCommand = program.command("listing").description("Listing operations");

    // Create listing
    listingCommand
        .command("create <assetId> <price>")
        .description("Create a listing for an NFT ticket")
        .option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async (assetId: string, price: string, options: any) => {
            try {
                const assetIdNum = parseInt(assetId);
                const priceNum = BigInt(price);

               
                const appId = parseInt(listingCommand.optsWithGlobals().app || options.app);
                if (isNaN(appId) || appId <= 0) throw new Error("Application ID is required; pass --app or set APP_ID");

                const mnemonic = listingCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");

                const sender = algosdk.mnemonicToSecretKey(mnemonic);
                const ctx = getClientContext(sender, appId);

                console.log(`Creating listing for asset ${assetIdNum} at price ${price} microAlgos`);

                 
                const payment = await ctx.client.algorand.createTransaction.payment({
                    receiver: ctx.client.appAddress,
                    amount: AlgoAmount.MicroAlgos(100_000), // small payment to cover MBR for the listing transaction
                    sender: sender.addr,
                })

                const xfer = await ctx.client.algorand.createTransaction.assetTransfer({
                    assetId: BigInt(assetIdNum),
                    receiver: ctx.client.appAddress,
                    amount: BigInt(1),
                    sender: sender.addr,
                })

                const result = await ctx.client.send.newListing({
                    args: {
                        xfer: xfer,
                        unitaryPrice: priceNum,
                        mbrPay: payment,
                    },
                    sender: sender.addr,
                });

                console.log("Listing created successfully for asset ", assetId, 
                    "with owner ", sender.addr.toString(), "with price ", priceNum.valueOf());
                

            } catch (error) {
                console.error("Error creating listing:", error);
                process.exit(1);
            }
        });

    // Change price
    listingCommand
        .command("price <assetId> <newPrice>")
        .description("Change the price of a listing")
        .option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async (assetId: string, newPrice: string, options: any) => {
            try {

                const appId = parseInt(listingCommand.optsWithGlobals().app || options.app);
                const assetIdNum = parseInt(assetId);
                const newPriceNum = BigInt(newPrice);

                if (isNaN(appId) || isNaN(assetIdNum)) throw new Error("Invalid IDs");

                const mnemonic = listingCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");

                const sender = algosdk.mnemonicToSecretKey(mnemonic);
                const ctx = getClientContext(sender, appId);

                console.log(`Changing price for asset ${assetIdNum} to ${newPrice} microAlgos`);

                const result = await ctx.client.send.changePrice({
                    args: {
                        asset: BigInt(assetIdNum),
                        newPrice: newPriceNum,
                    },
                    sender: sender.addr,
                });

                console.log("Price updated successfully");
                console.log(`Transaction ID: ${result.txIds}`);
            } catch (error) {
                console.error("Error changing price:", error);
                process.exit(1);
            }
        });

    // Withdraw asset
    listingCommand
        .command("withdraw <assetId>")
        .description("Withdraw an asset from listing")
        .option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async (assetId: string, options: any) => {
            try {

                const appId = parseInt(listingCommand.optsWithGlobals().app || options.app);
                const assetIdNum = parseInt(assetId);

                if (isNaN(appId) || isNaN(assetIdNum)) throw new Error("Invalid IDs");

                const mnemonic = listingCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");

                const sender = algosdk.mnemonicToSecretKey(mnemonic);
                const ctx = getClientContext(sender, appId);

                console.log(`Withdrawing asset ${assetIdNum}`);

                const result = await ctx.client.send.withdrawAsset({
                    args: {
                        asset: BigInt(assetIdNum),
                    },
                    sender: sender.addr,
                    extraFee: (2000).microAlgos()
                });

                console.log("Asset withdrawn successfully");
                console.log(`Transaction ID: ${result.txIds}`);
            } catch (error) {
                console.error("Error withdrawing asset:", error);
                process.exit(1);
            }
        });

    // Opt-in to asset
    listingCommand
        .command("optin <assetId>")
        .description("Opt-in the contract to an asset")
        .option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
        .option("-m, --mnemonic <phrase>", "Sender mnemonic")
        .action(async (assetId: string, options: any) => {
            try {
               
                const appId = parseInt(listingCommand.optsWithGlobals().app || options.app);
                if (isNaN(appId) || appId <= 0) throw new Error("Application ID is required; pass --app or set APP_ID");

                const assetIdNum = parseInt(assetId);

                //const mnemonic = options.mnemonic || process.env.MNEMONIC;
                const mnemonic = listingCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");

                const sender = algosdk.mnemonicToSecretKey(mnemonic);
                const ctx = getClientContext(sender, appId);

                console.log(`Opting in to asset ${assetIdNum}`);
                
                const mbrPay = await ctx.client.algorand.createTransaction.payment({
                    receiver: ctx.client.appAddress,
                    amount: AlgoAmount.MicroAlgos(100_000), 
                    sender: sender.addr,
                })

                const result = await ctx.client.send.optInToAsset({
                    args: {
                        asset: BigInt(assetIdNum),
                        mbrPay: mbrPay,
                    },
                    sender: sender.addr,
                    extraFee: (1_000).microAlgos()
                });

                console.log("Opted in to asset", assetIdNum);

            } catch (error) {
                console.error("Error opting in:", error);
                process.exit(1);
            }
        });


      

        listingCommand
            .command("setup <network>")
            .description("Deploy the application on the given network and create a funded test account")
            //.option("-a, --app <id>", "Application ID", process.env.APP_ID || "0")
            .action(async (network: string) => {
                try {
                    const validNets = ["localnet", "testnet", "mainnet"];
                    if (!validNets.includes(network)) {
                        throw new Error(`network must be one of ${validNets.join(", ")}`);
                    }

                
                    console.log(`Deploying application to '${network}'...`);

                    
                    // Load and execute the deploy function
                    const { deploy } = await import("../../smart_contracts/ticketing_platform/deploy-config");
                    const address = await deploy();

                    console.log("Application deployed successfully.");

                    if (network !== "mainnet") {
                        console.log("Creating a funded test account...");

                        const algorand = AlgorandClient.fromEnvironment();
                        const deployer = await algorand.account.fromEnvironment("DEPLOYER");

                        console.log("deployer address: ", deployer.addr.toString());

                        const sellerKey = algosdk.generateAccount();
                        const seller = {
                            ...sellerKey,
                            signer: algosdk.makeBasicAccountTransactionSigner(sellerKey),
                        };
                        algorand.account.setDefaultSigner(seller);

                        console.log("application address: ", address.toString());

                        
                        const sellerMnemonic = algosdk.secretKeyToMnemonic(seller.sk);
                        console.log(`Seller account address: ${seller.addr}`);
                        console.log(`Seller account mnemonic: ${sellerMnemonic}`);

                       
                        await algorand.account.ensureFunded(seller.addr, deployer, AlgoAmount.Algos(1));
                        console.log("Seller account funded with 1 ALGO");

                         const asset = await algorand.send.assetCreate({
                                sender: seller.addr,
                                assetName: 'asset',
                                url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
                                total: BigInt(1),
                                decimals: 0,
                                manager: seller.addr,
                                reserve: seller.addr,
                                freeze: seller.addr,
                                clawback: address,
                            }
                        )

                        console.log("created asset: ", asset.assetId)

                        await algorand.send.assetOptIn({
                            assetId: asset.assetId,
                            sender: seller.addr
                        })

                        console.log(`${seller.addr} opted in to ${asset.assetId}`)

                        const buyerKey = algosdk.generateAccount();
                        const buyer = {
                            ...buyerKey,
                            signer: algosdk.makeBasicAccountTransactionSigner(buyerKey),
                        };
                        algorand.account.setDefaultSigner(buyer);

                        const buyerMnemonic = algosdk.secretKeyToMnemonic(buyer.sk);
                        console.log(`Buyer account address: ${buyer.addr}`);
                        console.log(`Buyer account mnemonic: ${buyerMnemonic}`);

                        

                        await algorand.account.ensureFunded(buyer.addr, deployer, AlgoAmount.Algos(1));
                        console.log("Buyer account funded with 1 ALGO");

                        await algorand.send.assetOptIn({
                            assetId: asset.assetId,
                            sender: buyer.addr
                        })

                        console.log(`${buyer.addr} opted in to ${asset.assetId}`)

                        
                    }
                } catch (error) {
                    console.error("Error during setup:", error);
                    process.exit(1);
                }
            
            });


    listingCommand
            .command("account")
            .description("Generate a funded test account")
            .action(async () => {
                try {
                    
                    console.log("Creating a funded test account...");

                    const algorand = AlgorandClient.fromEnvironment();
                    const deployer = await algorand.account.fromEnvironment("DEPLOYER");


                    const accountKey = algosdk.generateAccount();
                    const account = {
                        ...accountKey,
                        signer: algosdk.makeBasicAccountTransactionSigner(accountKey),
                    };
                    algorand.account.setDefaultSigner(account.signer);


                        
                    const accountMnemonic = algosdk.secretKeyToMnemonic(account.sk);
                    console.log(`Account address: ${account.addr}`);
                    console.log(`Account mnemonic: ${accountMnemonic}`);

                       
                    await algorand.account.ensureFunded(account.addr, deployer, AlgoAmount.Algos(1));
                    console.log("Account funded with 1 ALGO");

                        

                        
                    
                } catch (error) {
                    console.error("Error during setup:", error);
                    process.exit(1);
                }
            
})

listingCommand
            .command("opt-in <assetId>")
            .description("opt in given account to given asset")
            .option("-m, --mnemonic <phrase>", "Sender mnemonic")
            .action(async (assetId: string, options: any) => {
                try {
                    
                const assetIdNum = parseInt(assetId);

                const mnemonic = listingCommand.optsWithGlobals().mnemonic.toString() || options.mnemonic.toString();
                if (!mnemonic) throw new Error("MNEMONIC required");


                const account = algosdk.mnemonicToSecretKey(mnemonic);
                const algorand = AlgorandClient.fromEnvironment();

                await algorand.send.assetOptIn({
                    assetId: BigInt(assetIdNum),
                    sender: account.addr
                })

                console.log("account: ", account.addr, "opted in to asset: ", assetIdNum);

                    
                } catch (error) {
                    console.error("Error during setup:", error);
                    process.exit(1);
                }
            
})

listingCommand
            .command("algo-balance <address>")
            .description("view balance of given address")
            .action(async (address: string, options: any) => {
                try {
                    
                const account = address


                const algorand = AlgorandClient.fromEnvironment();

                const balance = (await algorand.account.getInformation(account)).balance

                console.log("balance of account ", account)
                console.log(balance, "mA")
                    
                } catch (error) {
                    console.error("Error during setup:", error);
                    process.exit(1);
                }
            
})

listingCommand
            .command("asset-balance <address> <assetId>")
            .description("view balance of given address")
            .action(async (address: string, assetId: string) => {
                try {
                    
                //Address from string
                const account = Address.fromString(address)
                const assetIdNum = parseInt(assetId)

                const algorand = AlgorandClient.fromEnvironment();

                const units = (await algorand.asset.getAccountInformation(account, BigInt(assetIdNum))).balance;

                console.log("balance of account ", account.toString())
                console.log(units, "units of asset ", assetIdNum, "owned")

                    
                } catch (error) {
                    console.error("Error during setup:", error);
                    process.exit(1);
                }
            
})



    
}


/*

Deploying application to 'localnet'...
=== Deploying TicketingPlatform ===
Idempotently deploying app "TicketingPlatform" from creator KF7WVAXN7OQMKFITBVP5IN55J5UEESGBPRQBZ4C5BKBZRKSQVRUWKKM5MQ using 670 bytes of AVM bytecode and 4 bytes of AVM bytecode
Existing app TicketingPlatform found by creator KF7WVAXN7OQMKFITBVP5IN55J5UEESGBPRQBZ4C5BKBZRKSQVRUWKKM5MQ, with app id 1002 and version 1.0.
No detected changes in app, nothing to do.
Application deployed successfully.
Creating a funded test account...
deployer address:  KF7WVAXN7OQMKFITBVP5IN55J5UEESGBPRQBZ4C5BKBZRKSQVRUWKKM5MQ
application address:  O3VYQKJ45XILV2GVDO44LM2IGPUD2QYRXNFX5K4ZDC2B4BD4ZZXU5AQG24
Seller account address: 37N37RPHDAF26ZI2UHKM74E35ZLDOROTXJ5Z7TOTSSDRKEEUROZQLNUI3Q
Seller account mnemonic: ready aspect light flavor choice napkin wolf meat twice radar doctor dream wife lady head pioneer letter opera mule pony learn account wait able siege
Seller account funded with 1 ALGO
Created asset asset with 1 units and 0 decimals created by 37N37RPHDAF26ZI2UHKM74E35ZLDOROTXJ5Z7TOTSSDRKEEUROZQLNUI3Q with ID 1021 via transaction KWMKUPQXGYOJYDTVTMMCC5KUGNQT54WSRNV5ABAQK7YC2DS4EG7A
created asset:  1021n
Opting in 37N37RPHDAF26ZI2UHKM74E35ZLDOROTXJ5Z7TOTSSDRKEEUROZQLNUI3Q to asset with ID 1021 via transaction EO3KJQDTVWVLYL5EFJFGLPPNZIZVVCUGZR3KQV6IGS6XNXT4L2BQ
37N37RPHDAF26ZI2UHKM74E35ZLDOROTXJ5Z7TOTSSDRKEEUROZQLNUI3Q opted in to 1021
Buyer account address: QAMEEYYVBKDMMXQLLQRD6ESKG6WGHRYYRWTUPDFMTGCVKLLOAA4LJ6ED7A
Buyer account mnemonic: torch vendor area blind tobacco inject banana habit hip chimney scale receive reject drill matter design correct dismiss song super eager humor dilemma abstract naive
Buyer account funded with 1 ALGO
Opting in QAMEEYYVBKDMMXQLLQRD6ESKG6WGHRYYRWTUPDFMTGCVKLLOAA4LJ6ED7A to asset with ID 1021 via transaction OLMIADHZ73EGHJQX5JWSW36XQXQT6TH5NQ2DPVFY47ZSPRMJRRFQ
QAMEEYYVBKDMMXQLLQRD6ESKG6WGHRYYRWTUPDFMTGCVKLLOAA4LJ6ED7A opted in to 1021

*/