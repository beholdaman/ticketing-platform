/*import { AlgorandClient, Config, getAccountInformation, populateAppCallResources } from '@algorandfoundation/algokit-utils'
import { registerDebugEventHandlers } from '@algorandfoundation/algokit-utils-debug'
import { algorandFixture } from '@algorandfoundation/algokit-utils/testing'
import algosdk, { Address, makeApplicationOptInTxnFromObject, waitForConfirmation, OnApplicationComplete, Account, ABIMethod, getApplicationAddress } from 'algosdk'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TicketingPlatformFactory } from '../artifacts/ticketing_platform/TicketingPlatformClient'

import { AlgoAmount } from '@algorandfoundation/algokit-utils/types/amount'
import { AlgoConfig } from '@algorandfoundation/algokit-utils/types/network-client'
//import { Uint64 } from '@algorandfoundation/algorand-typescript-testing/impl/primitives'
import { AppClient } from '@algorandfoundation/algokit-utils/types/app-client'
import { TransactionSignerAccount } from '@algorandfoundation/algokit-utils/types/account'
import {abimethod, arc4} from '@algorandfoundation/algorand-typescript'
import { Asset, BoxReference } from 'algosdk/dist/types/client/v2/algod/models/types'
import { TestExecutionContext } from '@algorandfoundation/algorand-typescript-testing'
//import { AssignedTicketKey} from '../artifacts/ticketing_platform/TicketingPlatformClient'
import { AssignedTicketKey } from './contract.algo'
import { a } from 'vitest/dist/chunks/suite.B2jumIFP'
import { balance } from '@algorandfoundation/algorand-typescript/op'
//import { AssignedTicketKey } from './contract.algo'

//21 test di integrazione



describe('TicketingPlatform contract', () => {
  const localnet = algorandFixture()
  beforeAll(() => {
    Config.configure({
      debug: true,
      // traceAll: true,
    })
    registerDebugEventHandlers()
  })
  beforeEach(localnet.newScope, 100_000)

  const algodConfig = {
    server: 'http://localhost/',
    port: 4001,
    token: 'a'.repeat(64),
    network: localnet

  }
  const algodClient = AlgorandClient.fromConfig({algodConfig}).client.algod;

  
  

  const deploy = async (account: Account & TransactionSignerAccount) => {
    const factory = localnet.algorand.client.getTypedAppFactory(TicketingPlatformFactory, {
      defaultSender: account.addr,
      defaultSigner: account.signer,
    })

    const { appClient } = await factory.deploy({
      onUpdate: 'append',
      onSchemaBreak: 'append',
    })
    localnet.algorand.account.ensureFunded(appClient.appAddress, account.addr, AlgoAmount.MicroAlgos(100_000))

    return { client: appClient }
  }



 

  test('optIn', async() => {
    const {testAccount, algorand} = localnet.context;
    //const amount = await algodClient.accountInformation(testAccount.addr).do().amount();
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const ctx = new TestExecutionContext();
    
  
    const balance = (await algorand.account.getInformation(testAccount)).balance
    console.log('test account balance', balance);

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance
    console.log('app balance', appBalance);
    
    const asset = await algorand.send.assetCreate({
        sender: testAccount,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: client.appClient.appAddress,
        reserve: client.appClient.appAddress,
        freeze: client.appClient.appAddress,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000) //per coprire transazione interna
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appClient.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

   await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      sender: testAccount,
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    
    const contractAddress = getApplicationAddress(client.appClient.appId);

    const result = await client.send.isOptedInTo({args: {asset: asset.assetId}, populateAppCallResources: true});
    const balanceAfterOptIn = (await algorand.account.getInformation(testAccount)).balance
    const appBalanceAfterOptIn = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    
  })

   test('optInShouldFailWithLowMbr', async() => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 1_000;    


    const balance = (await algorand.account.getInformation(testAccount)).balance
    console.log('test account balance', balance);

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance
    console.log('app balance', appBalance);
    
    const asset = await algorand.send.assetCreate({
        sender: testAccount,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount,
        reserve: testAccount,
        freeze: testAccount,
        clawback: testAccount
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr - 1)
    })

  
    

    await expect(() =>  client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })
  ).rejects.toThrowError('minimum balance requirement for opt in is not met');
    

    const check = await client.send.isOptedInTo({ args: { asset: asset.assetId } })
    expect(check.return).toBe(false);

    

  })

  


  
  test('optInShoulFailWithWrongMbrReceiver', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    
  
    const balance = (await algorand.account.getInformation(testAccount)).balance
    
  
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance
    
    
    const asset = await algorand.send.assetCreate({
        sender: testAccount,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount,
        reserve: testAccount,
        freeze: testAccount,
        clawback: client.appClient.appAddress
  })
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: testAccount.addr,
      amount: AlgoAmount.MicroAlgos(optInMbr - 1)
    })

    

    await expect(() =>  (client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })
    )).rejects.toThrowError('receiver of the payment is not the contract');
    

    const check = await client.send.isOptedInTo({ args: { asset: asset.assetId } })
    expect(check.return).toBe(false);

   

  })

  test('newListingSuccess', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    const newListing = await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })

  
})



  test('newListingShouldFailIfListingAlreadyExists', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!

    console.log("testAccount:", testAccount.addr.toString());
    console.log("application address:", client.appAddress.toString());

    
    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(2_000), 
      sender: testAccount.addr
    })
    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount.addr,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const xfer2 = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount.addr
    });

    const mbrPay2 = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount.addr
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_111,
        mbrPay: mbrPay
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: testAccount.addr
    })

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer2,
        unitaryPrice: 2_222,
        mbrPay: mbrPay2
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: testAccount.addr

    })).rejects.toThrowError();

    

  })

  test('newListingShouldFailWithWrongMbrReciever', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

   

    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

 
    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    

     console.log("testAccount:", testAccount.addr.toString());
    console.log("application address:", client.appAddress.toString());

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: testAccount,
      sender: testAccount
    });
   
    await expect(() =>  client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_111,
        mbrPay: mbrPay
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })).rejects.toThrowError('Receiver for payment is not the application')


  });

  //'Insufficient funds to create listing'
  test('newListingShouldFailWithInsufficentMbr', async () => {

    const {testAccount, algorand} = localnet.context;
    //const amount = await algodClient.accountInformation(testAccount.addr).do().amount();
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!

     const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

   

    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(listingMbr - 2),
      receiver: client.appAddress,
      sender: testAccount
    });

   
    


    

   
    await expect(() =>  (client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_111,
        mbrPay: mbrPay
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })
  )).rejects.toThrowError('Insufficient funds to create listing')

    

    
    

    

  });

  //'Asset receiver is not the application'
  test('newListingShouldFailWithWrongAssetReceiver', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!
    //const other =  algorand.account.random();

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    

    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )

  const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

  await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      }, 
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) 
    })
   
  


    

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: testAccount,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

   
    

    

    

   
    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_111,
        mbrPay: mbrPay
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })).rejects.toThrowError('Asset receiver is not the application')
    
   
 

  });

  //Asset must be unique
  test('newListingShouldFailWithNonUniqueAsset', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!
    const other =  algorand.account.random();

     const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(2),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(2), 
      assetId: asset.assetId,
    })

    

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

   
    

    const res1 =  await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      }, 
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) 
    })

    

   
    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_111,
        mbrPay: mbrPay
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })).rejects.toThrowError('Asset must be unique')
    
    
   
  })

  test('changePriceSuccess', async () => {

   const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })


    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    const newListing = await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })


  const price = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(price).toEqual(1_234n)

  
  const changePrice = await client.send.changePrice({
    args: {
      asset: asset.assetId,
      newPrice: 6_789
    }
  })

  const newPrice = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(newPrice).toEqual(6_789n)

  })

  test('changePriceShouldFailIfListingDoesNotExists', async () => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

 

    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) //to cover inner transaction cost
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    const newListing = await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })


  const price = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(price).toEqual(1_234n)

  
  await expect(() => client.send.changePrice({
    args: {
      asset: BigInt(88888), 
      newPrice: 6_789
    }
  })).rejects.toThrowError('Listing for given asset does not exist');

  

  const newPrice = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(newPrice).toEqual(1_234n)

  })

  test('chanegPriceShouldFailIfCallerIsNotSeller', async () => {

    //I have to fund the other account

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;


    const other = await algorand.account.random();
    const dispenser = await algorand.account.localNetDispenser();
    await algorand.account.ensureFunded(
      other.addr,
      dispenser,
      (1).algo()
    )

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })


    const optIn = await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      //populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000) 
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    const newListing = await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000)
    })


  const price = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(price).toEqual(1_234n)

  
  await expect(() => client.send.changePrice({
    args: {
      asset: BigInt(asset.assetId), 
      newPrice: 6_789
    },
    sender: other
  })).rejects.toThrowError('Only the owner of this listing can change its price');

  

  const newPrice = (await client.send.getBoxValue({args: {asset: asset.assetId}})).return?.unitaryPrice
  expect(newPrice).toEqual(1_234n)

  })

  test('buySuccess', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))
    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))


     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )

    await algorand.send.assetTransfer({
      sender: seller,
      receiver: seller,
      assetId: BigInt(asset.assetId),
      amount: BigInt(0)
    })

    await algorand.send.assetTransfer({
      sender: buyer,
      receiver: buyer,
      assetId: BigInt(asset.assetId),
      amount: BigInt(0)
    })
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),  //to cover inner transaction cost
      sender: seller
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234),
      sender: buyer.addr,
      receiver: seller.addr
    })

    await client.send.buy({
      args: {
          asset: asset.assetId,
          buyPay: buyPay
      },
      extraFee: AlgoAmount.MicroAlgos(2_000),
      sender: buyer,
      populateAppCallResources: true
    });




  })

  test('buyShouldFailForNonExistingListing', async () => {
    
    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    console.log("testAccount:", testAccount.addr.toString());
    console.log("seller: ", seller.addr.toString());
    console.log("buyer: ", buyer.addr.toString());

     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )

    await algorand.send.assetTransfer({
      assetId: BigInt(asset.assetId),
      amount: BigInt(0),
      sender: seller,
      receiver: seller
    })

    await algorand.send.assetTransfer({
      assetId: BigInt(asset.assetId),
      amount: BigInt(0),
      sender: buyer,
      receiver: buyer
    })
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

   
    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),  
   
    })

    

    /*const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234),
      sender: buyer.addr,
      receiver: seller.addr
    })

    await expect(() => client.send.buy({
      args: {
          asset: asset.assetId,
          buyPay: buyPay
      },
      extraFee: AlgoAmount.MicroAlgos(2_000),
      sender: buyer.addr,
      populateAppCallResources: true
    })).rejects.toThrowError('Listing for given asset does not exist');

   

  })

  //Insufficient payment
  test('buyShoulFailWithInsufficientPayment', async () => {

        const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))


     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

   

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000), 
      sender: seller
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234 - 1), //low price
      sender: buyer.addr,
      receiver: seller.addr
    })

    await expect(() => client.send.buy({
      args: {
          asset: asset.assetId,
          buyPay: buyPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: buyer,
      populateAppCallResources: true
    })).rejects.toThrowError('Insufficient payment');

    

  })

  //Pay receiver must be owner of the listing
  test('buyShouldFailWithWrongPayReciever', async () => {

            const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;

    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const other = algorand.account.random();
    await algorand.account.ensureFunded(other, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    console.log("seller:", seller.addr.toString());
    console.log("buyer: ", buyer.addr.toString());
    console.log("other: ", other.addr.toString());

     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

   

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000), 
      sender: seller
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234), 
      sender: buyer.addr,
      receiver: other.addr
    })

    await expect(() => client.send.buy({
      args: {
          asset: asset.assetId,
          buyPay: buyPay
      },
      extraFee: AlgoAmount.MicroAlgos(2_000),
      sender: buyer,
      populateAppCallResources: true
    })).rejects.toThrowError('Pay receiver must be owner of the listing');

    

  })

  test('withdrawSuccess', async () => {

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const price = 1_234

  
    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const other = algorand.account.random();
    await algorand.account.ensureFunded(other, testAccount, AlgoAmount.MicroAlgos(1_000_000))



     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })


    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),  //to cover inner transaction cost
      sender: seller
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234), //low price
      sender: buyer.addr,
      receiver: seller.addr
    })

    await client.send.withdrawAsset({
      args: {
        asset: asset.assetId
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })




  })

  //No listing exists for given asset
  test('withdrawFailsIfLisingDoesNotExist', async () => {

        const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const price = 1_234

    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const other = algorand.account.random();


     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),  //to cover inner transaction cost
      
    })

    

    

   

    await expect(() => client.send.withdrawAsset({
      args: {
        asset: asset.assetId
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller.addr
    })).rejects.toThrowError('No listing exists for given asset');

   

  })

  //Only owner can withdraw assets
  test('withdrawFailsIfCallerIsNotOwner', async () => {

            const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const price = 1_234

     const sellerBalance = 1_000_000
    const seller = algorand.account.random();
    await algorand.account.ensureFunded(seller, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const buyerBalance = 1_000
    const buyer = algorand.account.random();
    await algorand.account.ensureFunded(buyer, testAccount, AlgoAmount.MicroAlgos(1_000_000))

    const other = algorand.account.random();
    await algorand.account.ensureFunded(other, testAccount, AlgoAmount.MicroAlgos(1_000_000))



     const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: 'https://google.com',
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appClient.appAddress,
        extraFee: AlgoAmount.MicroAlgo(1_000)
    }
  )
   
    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: AlgoAmount.MicroAlgos(optInMbr)
    })

    

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: payTxn
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),  //to cover inner transaction cost
      sender: seller
    })

    

    const xfer = algorand.createTransaction.assetTransfer({
      receiver: client.appAddress,
      sender: testAccount,
      amount: BigInt(1),
      assetId: asset.assetId,
    })

    const mbrPay = algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgo(listingMbr),
      receiver: client.appAddress,
      sender: testAccount
    });

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: mbrPay
      },
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: seller
    })

    const buyPay = await algorand.createTransaction.payment({
      amount: AlgoAmount.MicroAlgos(1_234), //low price
      sender: buyer.addr,
      receiver: other.addr
    })

    await expect(() =>  client.send.withdrawAsset({
      args: {
        asset: asset.assetId
      },
      populateAppCallResources: true,
      extraFee: AlgoAmount.MicroAlgos(1_000),
      sender: other.addr
    })).rejects.toThrowError('Only owner can withdraw assets');


  })


})*/

//--------------------------------------------




import { AlgorandClient, Config, getAccountInformation, microAlgos, populateAppCallResources } from '@algorandfoundation/algokit-utils'
import { registerDebugEventHandlers } from '@algorandfoundation/algokit-utils-debug'
import { algorandFixture } from '@algorandfoundation/algokit-utils/testing'
import algosdk, { Address, makeApplicationOptInTxnFromObject, waitForConfirmation, OnApplicationComplete, Account, ABIMethod, getApplicationAddress, AssetHolding } from 'algosdk'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TicketingPlatformFactory } from '../artifacts/ticketing_platform/TicketingPlatformClient'

import { AlgoAmount } from '@algorandfoundation/algokit-utils/types/amount'
import { AlgoConfig } from '@algorandfoundation/algokit-utils/types/network-client'
//import { Uint64 } from '@algorandfoundation/algorand-typescript-testing/impl/primitives'
import { AppClient } from '@algorandfoundation/algokit-utils/types/app-client'
import { TransactionSignerAccount } from '@algorandfoundation/algokit-utils/types/account'
import {abimethod, arc4, op} from '@algorandfoundation/algorand-typescript'
import { Asset, BoxReference } from 'algosdk/dist/types/client/v2/algod/models/types'
import { TestExecutionContext } from '@algorandfoundation/algorand-typescript-testing'
//import { AssignedTicketKey} from '../artifacts/ticketing_platform/TicketingPlatformClient'
import { AssignedTicketKey } from './contract.algo'
import { a } from 'vitest/dist/chunks/suite.B2jumIFP'
import { balance } from '@algorandfoundation/algorand-typescript/op'
//import { AssignedTicketKey } from './contract.algo'

//21 test di integrazione



describe('TicketingPlatform contract', () => {
  const localnet = algorandFixture()
  beforeAll(() => {
    Config.configure({
      debug: true,
      // traceAll: true,
    })
    registerDebugEventHandlers()
  })
  beforeEach(localnet.newScope, 100_000)

  const algodConfig = {
    server: 'http://localhost/',
    port: 4001,
    token: 'a'.repeat(64),
    network: localnet

  }
  const algodClient = AlgorandClient.fromConfig({algodConfig}).client.algod;

  
  

  const deploy = async (account: Account & TransactionSignerAccount) => {
    const factory = localnet.algorand.client.getTypedAppFactory(TicketingPlatformFactory, {
      defaultSender: account.addr,
      defaultSigner: account.signer,
    })

    const { appClient } = await factory.deploy({
      onUpdate: 'append',
      onSchemaBreak: 'append',
    })
    localnet.algorand.account.ensureFunded(appClient.appAddress, account.addr, AlgoAmount.MicroAlgos(100_000))

    return { client: appClient }
  }


  test('optInSuccess', async () => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());
    const balance = (await algorand.account.getInformation(seller.addr)).balance


    const fee = 1_000
    const numFees = 4
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: seller.addr
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

   

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3 tasse: transazione esterna, transazione interna, transazione composta
  
   

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    expect((await client.send.isOptedInTo({args: {asset: asset.assetId}, sender: testAccount})).return===true).toBe(true)
    
    //il seller ha perso optinmbr ma si tiene l'asset
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);


    //l'applicazione ha ricevuto optinmbr ma non ha l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true);
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance===BigInt(0)).toBe(true);

    

   
   


  })


  test('optInFailsIfOptedIn', async () => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());
    const balance = (await algorand.account.getInformation(seller.addr)).balance


    const fee = 1_000
    const numFees = 4
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: seller.addr
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


     const optInPay1 = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse
    

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento

     await expect(() => client.send.optInToAsset({ 
      args: {
        asset: asset.assetId,
        mbrPay: optInPay1
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    })).rejects.toThrow("contract already opted in to asset");

      

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    //opt in avvenuto
    expect((await client.send.isOptedInTo({args: {asset: asset.assetId}, sender: testAccount})).return===true).toBe(true)
    
    //il seller ha perso optinmbr ma si tiene l'asset
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);


    //l'applicazione ha ricevuto optinmbr ma non ha l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true);
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance===BigInt(0)).toBe(true);

    

   
   


  })

  test('optInFailsIfWrongPaymentReceiver', async () => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());
    const balance = (await algorand.account.getInformation(seller.addr)).balance

    const other = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());


    const fee = 1_000
    const numFees = 1
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: seller.addr
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: other.addr, //other receiver
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    

    

     await expect(() => client.send.optInToAsset({ 
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    })).rejects.toThrow("receiver of the payment is not the contract");

      

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

   
    //il seller non ha perso optinmbr e si tiene l'asset
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf()  - fee*numFees).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);


    //l'applicazione non ha ricevuto optinmbr e non ha l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf() === appBalance.valueOf()).toBe(true);
    //opt in non avvenuto
    expect((await client.send.isOptedInTo({args: {asset: asset.assetId}, sender: testAccount})).return===false).toBe(true)
  
  })


    test('optInFailsIfInsufficientPayment', async () => {

     const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());
    const balance = (await algorand.account.getInformation(seller.addr)).balance

    const other = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());


    const fee = 1_000
    const numFees = 1
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: seller.addr
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress, //other receiver
      amount: microAlgos(optInMbr - 1), //insufficient amount
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    

    

     await expect(() => client.send.optInToAsset({ 
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    })).rejects.toThrow("minimum balance requirement for opt in is not met");

      

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    
    
    //il seller non ha perso optinmbr e si tiene l'asset
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf()  - fee*numFees).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);


    //l'applicazione non ha ricevuto optinmbr e non ha l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf() === appBalance.valueOf()).toBe(true);
    //opt in non avvenuto
    expect((await client.send.isOptedInTo({args: {asset: asset.assetId}, sender: testAccount})).return===false).toBe(true)
  
  })




  test('newListingSuccess', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    

    const fee = 1_000
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: testAccount.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    });// -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr


    console.log("expected app balance: ", (appBalance.valueOf() + mbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - mbr.valueOf() - fee*8));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + mbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - mbr.valueOf() - fee*8).toBe(true);
    expect((await client.send.owner({args: {asset: asset.assetId}})).return===testAccount.toString()).toBe(true);
    expect((await client.send.price({args: {asset: asset.assetId}})).return===BigInt(1_234)).toBe(true);

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(0)).toBe(true);
    
  })

  /*test('newListingFailsWithExistingListing', async () => {


    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: testAccount.addr
    }) //0 tasse

    const payTxn1 = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


   

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    });// -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn1
      },
      sender: testAccount.addr
    })).rejects.toThrow("Listing for asset already exists");
    //tenta di trasferire un asset da un account che ne ha zero
    //del resto l'asset è unico


    console.log("expected app balance: ", (appBalance.valueOf() + mbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - mbr.valueOf() - fee*8));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + mbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - mbr.valueOf() - fee*8).toBe(true);
    expect((await client.send.owner({args: {asset: asset.assetId}})).return===testAccount.toString()).toBe(true);
    expect((await client.send.price({args: {asset: asset.assetId}})).return===BigInt(1_234)).toBe(true);

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(0)).toBe(true);
    
  })*/

  test('newListingFailsIfReceiverIsNotTheApplication', async () => {


    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
    const numFees = 5; //asset create, optin, box

    const account = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(account, microAlgos(100_000));

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    console.log("account address: ", account.addr.toString());

    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
 console.log("initial other account balance : ", (await algorand.account.getInformation(account)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )//1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
console.log("other account balance after asset creation : ", (await algorand.account.getInformation(account)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: account.addr, //incorrect receiver
      amount: microAlgos(listingMbr), 
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress, //incorrect reciever
      sender: testAccount.addr
    }) //0 tasse

  

    
  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after opt in call : ", (await algorand.account.getInformation(account)).balance.valueOf())

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    })).rejects.toThrow("Receiver for payment is not the application");
    //1 tassa anche se transazione respinta
    

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after new listing call : ", (await algorand.account.getInformation(account)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr


    console.log("expected app balance: ", (appBalance.valueOf() + optInMbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - optInMbr.valueOf() - fee*numFees));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //box non è stato creato

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    //l'asset resta in possesso del venditore
  })

  test('newListingFailsWithInsufficentFunds', async () => {


    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
    const numFees = 5; //asset create, optin, box

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )//1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: microAlgos(listingMbr - 1), //insufficent mbr
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: testAccount.addr
    }) //0 tasse

  

    
  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    })).rejects.toThrow("Insufficient funds to create listing");
    //1 tassa anche se transazione respinta
    

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr


    console.log("expected app balance: ", (appBalance.valueOf() + optInMbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - optInMbr.valueOf() - fee*numFees));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //box non è stato creato

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    //l'asset resta in possesso del venditore
  })

  test('newListingFailsWithNonUniqueAsset', async () => {

    //localnet.newScope()

    //invalid Box reference

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
    const numFees = 5;
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(2),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(2)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

     await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });

    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse



    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: testAccount.addr
    }) //0 tasse


  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

     
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    
  await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    })).rejects.toThrow("Asset must be unique");
  // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr

    console.log("expected app balance: ", (appBalance.valueOf() + optInMbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - optInMbr.valueOf() - fee*numFees));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //box non è stato creato

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(2)).toBe(true);


    
  })

  test('newListingFailsIfNoAssetsAreTransferred', async () => {


    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
    const numFees = 5; //asset create, optin, box


    const account = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(account, microAlgos(100_000));

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    console.log("account address: ", account.addr.toString());

    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
 console.log("initial other account balance : ", (await algorand.account.getInformation(account)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )//1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
console.log("other account balance after asset creation : ", (await algorand.account.getInformation(account)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: account.addr, //incorrect receiver
      amount: microAlgos(listingMbr), 
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(0),
      receiver: client.appAddress, //incorrect reciever
      sender: testAccount.addr
    }) //0 tasse

  

    
  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after opt in call : ", (await algorand.account.getInformation(account)).balance.valueOf())

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    })).rejects.toThrow("Receiver for payment is not the application");
    //1 tassa anche se transazione respinta
    

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after new listing call : ", (await algorand.account.getInformation(account)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr


    console.log("expected app balance: ", (appBalance.valueOf() + optInMbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - optInMbr.valueOf() - fee*numFees));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //box non è stato creato

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    //l'asset resta in possesso del venditore
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance===BigInt(0)).toBe(true);
  })

  test('newListingFailsIfZeroPrice', async () => {


    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

    const balance = (await algorand.account.getInformation(testAccount)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const fee = 1_000
    const numFees = 5; //asset create, optin, box


    const account = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(account, microAlgos(100_000));

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", testAccount.addr.toString());
    console.log("account address: ", account.addr.toString());

    
 console.log("initial account balance : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
 console.log("initial other account balance : ", (await algorand.account.getInformation(account)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: testAccount.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: testAccount.addr,
        reserve: testAccount.addr,
        freeze: testAccount.addr,
        clawback: client.appAddress
    }
  )//1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
console.log("other account balance after asset creation : ", (await algorand.account.getInformation(account)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: testAccount.addr,
      receiver: account.addr, //incorrect receiver
      amount: microAlgos(listingMbr), 
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress, //incorrect reciever
      sender: testAccount.addr
    }) //0 tasse

  

    
  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: testAccount.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after opt in call : ", (await algorand.account.getInformation(account)).balance.valueOf())

    await expect(() => client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 0,
        mbrPay: payTxn
      },
      sender: testAccount.addr
    })).rejects.toThrow("Receiver for payment is not the application");
    //1 tassa anche se transazione respinta
    

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("other account balance after new listing call : ", (await algorand.account.getInformation(account)).balance.valueOf())


    //min fee * 3 transazioni esterne (cerate asset, opt in, new listing) 
    // + 3 transazioni composte (opt in mbr, transaction, listing mbr) 
    // + 1_000 una transazione interna 
    // +1_000 per transazione di osservazione
    // fee * 8
    //l'applicazione riceve opt in mbr e listing mbr


    console.log("expected app balance: ", (appBalance.valueOf() + optInMbr.valueOf()))
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance: ", (await algorand.account.getInformation(testAccount)).balance.valueOf())
    console.log("expected account balance: ", (balance.valueOf()  - optInMbr.valueOf() - fee*numFees));

    expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf() === appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(testAccount)).balance.valueOf() === balance.valueOf() - optInMbr.valueOf() - fee*numFees).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}})).return===false).toBe(true); 
    //box non è stato creato

    //controllo possesso asset
    expect((await algorand.asset.getAccountInformation(testAccount, asset.assetId)).balance===BigInt(1)).toBe(true);
    //l'asset resta in possesso del venditore
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance===BigInt(0)).toBe(true);
  })


  test('buySuccess', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 8;
    const buyerFees = 6;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: seller.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())

    
   


    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: seller.addr,
    });
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_234).microAlgos(),
      sender: buyer.addr,
      receiver: seller.addr
    })

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await client.send.buy({
      args: {
        asset: asset.assetId,
        buyPay: buyPay
      },
      sender: buyer.addr,
      extraFee: (3 * fee).microAlgos()

    })
    //3 t interne + 1 t esterna + 1 t composta
    //5 tasse


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees + 1_234));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees - 1_234));


    //seller ha ricevuto il denaro dal buyer e mbr intero dall'applicazione
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() + 1_234 - fee*sellerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //buyer ha ricevuto l'asset e perso il denaro
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - 1_234 - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)


    //l'app ha perso l'asset e l'mbr. ha fatto opt out all'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await client.send.isOptedInTo({args: {asset: asset.assetId}, sender: testAccount})).return===false).toBe(true)

    //il box non esiste più
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===false).toBe(true);

   

  })


   test('buyFailsWithAbsentListing', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 5;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial seller balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())
 console.log("initial buyer balance : ", (await algorand.account.getInformation(buyer)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("seller balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())
console.log("buyer balance after asset creation : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: seller.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance before call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance after opt in call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    
   


    
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_234).microAlgos(),
      sender: buyer.addr,
      receiver: seller.addr
    })

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await expect( () => client.send.buy({
      args: {
        asset: asset.assetId,
        buyPay: buyPay
      },
      sender: buyer.addr,
      extraFee: (3 * fee).microAlgos()

    })).rejects.toThrow("Listing for given asset does not exist");
    //3 t interne + 1 t esterna + 1 t composta
    //5 tasse


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees - optInMbr.valueOf()));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller ha perso solo l'opt in e mbr e si è tenuto l'asset
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees - optInMbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)


    //buyer non ha potuto ricevere l'asset e si è tenuto il denaro
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //l'app ha ttenuto l'mbr dell'opt in ma non del listing, e non ha ottenut o l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)

    //il box non esiste più
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===false).toBe(true);

   

  })

  test('buyFailsWithInsufficientPayment', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 8;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial seller balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())
 console.log("initial buyer balance : ", (await algorand.account.getInformation(buyer)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("seller balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())
console.log("buyer balance after asset creation : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: seller.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance before call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance after opt in call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    
   await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: seller.addr,
    });


    
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_233).microAlgos(), //insufficient amount
      sender: buyer.addr,
      receiver: seller.addr
    })

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await expect( () => client.send.buy({
      args: {
        asset: asset.assetId,
        buyPay: buyPay
      },
      sender: buyer.addr,
      extraFee: (3 * fee).microAlgos()

    })).rejects.toThrow("Insufficient payment");
    //3 t interne + 1 t esterna + 1 t composta
    //5 tasse


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees - mbr.valueOf()));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller ha perso solo l'intero mbr e l'asset
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees - mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //buyer non ha potuto ricevere l'asset e si è tenuto il denaro
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //l'app ha ottenuto l'intero mbr e si è tenuto l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf() + mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)

    //il box esiste ancora
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===true).toBe(true);

  })


    test('buyFailsWithWrongPayReceiver', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 8;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const other = await algorand.account.random();
    await algorand.account.ensureFundedFromEnvironment(other, (1).algo());
    const otherBalance = (await algorand.account.getInformation(other.addr)).balance
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial seller balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())
 console.log("initial buyer balance : ", (await algorand.account.getInformation(buyer)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("seller balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())
console.log("buyer balance after asset creation : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: seller.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance before call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance after opt in call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    
   await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: seller.addr,
    });


    
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_234).microAlgos(), 
      sender: buyer.addr,
      receiver: other.addr //wrong receiver
    })

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await expect( () => client.send.buy({
      args: {
        asset: asset.assetId,
        buyPay: buyPay
      },
      sender: buyer.addr,
      extraFee: (3 * fee).microAlgos()

    })).rejects.toThrow("Pay receiver must be owner of the listing");
    //3 t interne + 1 t esterna + 1 t composta
    //5 tasse


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees - mbr.valueOf()));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller ha perso solo l'intero mbr e l'asset
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees - mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //buyer non ha potuto ricevere l'asset e si è tenuto il denaro
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)

    console.log("initial balance: ", otherBalance);
    console.log("final balance ", (await algorand.account.getInformation(other.addr)).balance)

    //other non ha ricevuto il denaro
    expect((await algorand.account.getInformation(other.addr)).balance.valueOf()===otherBalance.valueOf()).toBe(true)
    


    //l'app ha ottenuto l'intero mbr e si è tenuto l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf() + mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)

    //il box esiste ancora
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===true).toBe(true);

  })


   test('withdrawSuccess', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 11;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial account balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("account balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: seller.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())

    
   


    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: seller.addr,
    });
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_234).microAlgos(),
      sender: buyer.addr,
      receiver: seller.addr
    })


    await algorand.send.assetOptIn({
      sender: buyer.addr,
      assetId: asset.assetId
    })
    //opt in di buyer
    //1 tassa per buyer

    await client.send.withdrawAsset({
      args:{
        asset: asset.assetId,
      },
      sender: seller.addr,
      extraFee: (2000).microAlgos()
    })
    //1 transazione esterna + 2 transazioni interne
    //3 tasse

    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller ha riottenuto mbr e l'asset. Non ha venduto, quindi non ha ricevuto il pagamento 
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)


    //buyer non ha comprato. Non ha perso denaro e non ha ricevuto l'asset.
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //l'app ha restituiro mbr per intero e ha restituito l'asset a buyer. l'app non ha fatto opt in all'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect(((await client.send.isOptedInTo({args: {asset: asset.assetId},sender: testAccount})).return===false)).toBe(true)

    //il box è stato eliminato
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===false).toBe(true);

   

  })


  test('withdrawFailsWithNoListingPresent', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 4;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const other = await algorand.account.random();
    await algorand.account.ensureFundedFromEnvironment(other, (1).algo());
    const otherBalance = (await algorand.account.getInformation(other.addr)).balance
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial seller balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())
 console.log("initial buyer balance : ", (await algorand.account.getInformation(buyer)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("seller balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())
console.log("buyer balance after asset creation : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance before call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance after opt in call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    
   

    
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const buyPay = await algorand.createTransaction.payment({
      amount: (1_234).microAlgos(), 
      sender: buyer.addr,
      receiver: other.addr //wrong receiver
    })

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await expect( () => client.send.withdrawAsset({
      args: {
        asset: asset.assetId,
      },
      sender: seller.addr,
      extraFee: (2 * fee).microAlgos()

    })).rejects.toThrow("No listing exists for given asset");
    //2 t interne + 1 t esterna
    //3 tasse per seller


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees - mbr.valueOf()));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller non ha mai dato l'asset e non ha speso per creare il listing, ma ha dato optinmbr
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees - optInMbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)


    //buyer non ha comprato niente
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)

    console.log("initial balance: ", otherBalance);
    console.log("final balance ", (await algorand.account.getInformation(other.addr)).balance)

  
    //l'app ha ottenuto solo optin mbr e non ha ricevuto l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf() + optInMbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)

    //il box non è stato creato
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===false).toBe(true);

  })


  test('withdrawFailsWithIncorrectSender', async () => {

    //localnet.newScope()

    const {testAccount, algorand} = localnet.context;
    const {client} = await deploy(testAccount);
    const optInMbr = 100_000;
    const listingMbr = (await client.send.listingBoxMbr()).return?.microAlgo().valueOf()!;
    const mbr = optInMbr + listingMbr;

   

    const fee = 1_000
    const sellerFees = 7;
    const buyerFees = 1;

     const seller = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(seller, (1).algo());

     const buyer = await algorand.account.random()
    await algorand.account.ensureFundedFromEnvironment(buyer, (1).algo());

     const balance = (await algorand.account.getInformation(seller.addr)).balance
     const buyerBalance = (await algorand.account.getInformation(buyer.addr)).balance
    const appBalance = (await algorand.account.getInformation(client.appClient.appAddress)).balance

    const other = await algorand.account.random();
    await algorand.account.ensureFundedFromEnvironment(other, (1).algo());
    const otherBalance = (await algorand.account.getInformation(other.addr)).balance
   
    
  console.log("client address: ", client.appAddress.toString());
  console.log("account address: ", seller.addr.toString());
    
 console.log("initial seller balance : ", (await algorand.account.getInformation(seller)).balance.valueOf())
 console.log("initial buyer balance : ", (await algorand.account.getInformation(buyer)).balance.valueOf())


    const asset = await algorand.send.assetCreate({
        sender: seller.addr,
        assetName: 'asset',
        url: "C:/Users/cpass/Desktop/p2p-ticketing-platform/projects/p2p-ticketing-platform/nft.json",
        total: BigInt(1),
        decimals: 0,
        manager: seller.addr,
        reserve: seller.addr,
        freeze: seller.addr,
        clawback: client.appAddress
    }
  )
  //1 tassa

 console.log("asset id: ", asset.assetId);
console.log("seller balance after asset creation : ", (await algorand.account.getInformation(seller)).balance.valueOf())
console.log("buyer balance after asset creation : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

  
   expect((await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf()=== appBalance.valueOf()).toBe(true)
    expect((await algorand.account.getInformation(seller)).balance.valueOf() === balance.valueOf() - 1_000).toBe(true);
    expect((await algorand.asset.getAccountInformation(seller, asset.assetId)).balance===BigInt(1)).toBe(true);
    expect((await client.send.boxExists({args: {asset: asset.assetId}, sender: testAccount.addr})).return===false).toBe(true); 
    //1000 tasse


    const optInPay = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: optInMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance before opt in mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const payTxn = await algorand.createTransaction.payment({
      sender: seller.addr,
      receiver: client.appAddress,
      amount: listingMbr.microAlgos(),
    }) //0 tasse

    console.log("account balance after listing mbr : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    const xfer = await algorand.createTransaction.assetTransfer({
      assetId: asset.assetId,
      amount: BigInt(1),
      receiver: client.appAddress,
      sender: seller.addr
    }) //0 tasse

    console.log("account balance after asset transfer : ", (await algorand.account.getInformation(seller)).balance.valueOf())

  
    
  
    console.log("app balance before call: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("account balance before call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance before call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    await client.send.optInToAsset({
      args: {
        asset: asset.assetId,
        mbrPay: optInPay
      },
      extraFee: microAlgos(1_000),
      sender: seller.addr
    });
        //103_000 costo
      //3000 tasse: transazione esterna, transazione interna, transazione composta
       //100_000 pagamento
       //3 tasse

    console.log("account balance after opt in call : ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("buyer balance after opt in call : ", (await algorand.account.getInformation(buyer)).balance.valueOf())

    
   

    
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

    console.log("account balance after new listing call : ", (await algorand.account.getInformation(seller)).balance.valueOf())


    

    await client.send.newListing({ 
      args: {
        xfer: xfer,
        unitaryPrice: 1_234,
        mbrPay: payTxn
      },
      sender: seller.addr,
    });
    // -24_700 mA: 1_000 transazione esterna + 2_000 transazioni composte + listing mbr 21_700
    //1 t esterna + 2 t composte

     await algorand.send.assetTransfer({
      sender: buyer.addr,
      receiver: buyer.addr,
      assetId: asset.assetId,
      amount: BigInt(0)
     })
    //1 tassa per buyer


    await expect( () => client.send.withdrawAsset({
      args: {
        asset: asset.assetId,
      },
      sender: other.addr,
      extraFee: (2 * fee).microAlgos()

    })).rejects.toThrow("Only owner can withdraw assets");
    //2 t interne + 1 t esterna
    //3 tasse per seller


    console.log("expected app balance: ", (appBalance.valueOf()));
    console.log("app balance: ", (await algorand.account.getInformation(client.appClient.appAddress)).balance.valueOf())
    console.log("seller balance: ", (await algorand.account.getInformation(seller)).balance.valueOf())
    console.log("expected seller balance: ", (balance.valueOf() - fee*sellerFees - mbr.valueOf()));
    console.log("buyer balance: ", (await algorand.account.getInformation(buyer)).balance.valueOf())
    console.log("expected buyer balance: ", (buyerBalance.valueOf() - fee*buyerFees));


    //seller ha dato l'asset e pagato per tutto
    expect((await algorand.account.getInformation(seller.addr)).balance.valueOf()=== balance.valueOf() - fee*sellerFees - mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(seller.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)


    //buyer non ha comprato niente
    expect((await algorand.account.getInformation(buyer.addr)).balance.valueOf()=== buyerBalance.valueOf() - fee*buyerFees).toBe(true)
    expect((await algorand.asset.getAccountInformation(buyer.addr, asset.assetId)).balance.valueOf()=== BigInt(0)).toBe(true)

    console.log("initial balance: ", otherBalance);
    console.log("final balance ", (await algorand.account.getInformation(other.addr)).balance)

  
    //l'app ha ottenuto  mbr e ha tenuto l'asset
    expect((await algorand.account.getInformation(client.appAddress)).balance.valueOf()=== appBalance.valueOf() + mbr.valueOf()).toBe(true)
    expect((await algorand.asset.getAccountInformation(client.appAddress, asset.assetId)).balance.valueOf()=== BigInt(1)).toBe(true)

    //il box è stato creato e mai eliminato
   expect((await client.send.boxExists({args: {asset: asset.assetId }})).return===true).toBe(true);

  })



})