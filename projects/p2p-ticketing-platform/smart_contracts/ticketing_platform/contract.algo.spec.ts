import { Account, arc4, Global, OnCompleteAction } from '@algorandfoundation/algorand-typescript'
import { TestExecutionContext } from '@algorandfoundation/algorand-typescript-testing'
import { appOptedIn } from '@algorandfoundation/algorand-typescript/op'
import { afterEach, describe, expect, test } from 'vitest'
import { AssignedTicketKey, AssignedTicketValue, TicketingPlatform } from './contract.algo'
import { ByteLengthQueuingStrategy } from 'node:stream/web'
import { a } from 'vitest/dist/chunks/suite.B2jumIFP'

//24 test di unita'

const TEST_DECIMALS = 6

describe('ticketingPlatform', () => {

  

  const sender = Account();
  const ctx = new TestExecutionContext(sender.bytes);

  const optInMbr = Global.assetOptInMinBalance;

  const listingMbr = (4_00*48) + 2_500;

  afterEach( () => {
    ctx.reset();
  });

  /*test('optInSuccess', async () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000});
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

     ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
      contract.optInToAsset(asset, 
        ctx.any.txn.payment({
          sender: seller,
          receiver: testApp.address,
          amount: optInMbr
        })
      )
    })

     expect(ctx.txn.lastGroup.lastItxnGroup().getAssetTransferInnerTxn().assetAmount).
        toEqual(0);
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().xferAsset).
        toEqual(asset); //il mbr
    
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().assetReceiver===testApp.address).
        toEqual(true);


  })

  //receiver of the payment is not the contract
  test('optInShoulFailIfReceiverOfMbrIsNotContract', async () => {

     const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000});
    const other = ctx.any.account();
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    
    expect(() => {
      contract.optInToAsset(asset, 
        ctx.any.txn.payment({
          sender: seller,
          receiver: other, //dest sbagliato
          amount: optInMbr
        })
      )
    }).toThrowError('receiver of the payment is not the contract');


  })

  //minimum balance requirement for opt in is not met
  test('optInShouldFailIfPaymentAmountTooLow', async () => {

      const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000});
    const other = ctx.any.account();
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    
    expect(() => {
      contract.optInToAsset(asset, 
        ctx.any.txn.payment({
          sender: seller,
          receiver: testApp.address, 
          amount: optInMbr - 1 //quantita' troppo bassa
        })
      )
    }).toThrowError('minimum balance requirement for opt in is not met');

  })
 
  test('newListingSuccess', ()=> {
    
    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
  

    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;
      
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
        contract.optInToAsset(
          asset,
          ctx.any.txn.payment({
            amount: optInMbr,
            sender: seller,
            receiver: testApp.address
          })
        )
        contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: testApp.address
          })
        )
    });

        const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })
        
        const value = contract.assignedTicketlistings(key).value;

        expect(value.owner.native===seller).toEqual(true);
        expect(value.unitaryPrice.asUint64()).toEqual(price.asUint64());
    
    //check opt in
    expect(ctx.txn.lastGroup.lastItxnGroup().getAssetTransferInnerTxn().assetAmount).
        toEqual(0);
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().xferAsset).
        toEqual(asset); //il mbr
   
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().assetReceiver===testApp.address).
        toEqual(true); //al contratto
          
  });

  test('newListingInsufficientFundsFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    ctx.any.txn.applicationCall({
      sender: seller,
      appId: testApp,
      onCompletion: OnCompleteAction.OptIn
    })
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;

        //act
        expect(() =>  contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr - 1, //insufficient mbr
            receiver: testApp.address
          })
        )
        ).toThrowError('Insufficient funds to create listing');

        const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })

    expect(contract.assignedTicketlistings(key).exists).toBe(false);

  });

  test('newListingExistingListingFail', () => {
     const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    ctx.any.txn.applicationCall({
      sender: seller,
      appId: testApp,
      onCompletion: OnCompleteAction.OptIn
    })

    contract.newListing(
      ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: testApp.address
          })
    )
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;

        //act
        expect(() =>  contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: testApp.address
          })
        )
        ).toThrowError('Listing for asset already exists');

        const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })

    expect(contract.assignedTicketlistings(key).exists).toBe(true);

  });

  test('newListingWrongPayReceiverFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    const other = ctx.any.account()
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    ctx.any.txn.applicationCall({
      sender: seller,
      appId: testApp,
      onCompletion: OnCompleteAction.OptIn
    })
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;

        //act
        expect(() =>  contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: other //incorrect payment receiver
          })
        )
        ).toThrowError('Receiver for payment is not the application');

        const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })

    expect(contract.assignedTicketlistings(key).exists).toBe(false);


  });

  test('newListingWrongAssetReceiverFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    const other = ctx.any.account()
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    ctx.any.txn.applicationCall({
      sender: seller,
      appId: testApp,
      onCompletion: OnCompleteAction.OptIn
    })
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;

        //act
        expect(() =>  contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 1,
              assetReceiver: other //indirizzo sbagliato
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: testApp.address
          })
        )
        ).toThrowError('Asset receiver is not the application');

     const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })

    expect(contract.assignedTicketlistings(key).exists).toBe(false);

  });

  test('newListingIncorrectAmount', () => {

     const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    const other = ctx.any.account()
    
    
    const price = new arc4.Uint64(1_234);
    
    //arrange
    const testApp = ctx.ledger.getApplicationForContract(contract);

    ctx.any.txn.applicationCall({
      sender: seller,
      appId: testApp,
      onCompletion: OnCompleteAction.OptIn
    })
    
    const startingBalance = testApp.address.balance;
    
    const ledger = ctx.ledger;

        //act
        expect(() =>  contract.newListing(
          ctx.any.txn.assetTransfer({
              xferAsset: asset,
              assetAmount: 2,
              assetReceiver: testApp.address
          }),
          price,
          ctx.any.txn.payment({
            amount: listingMbr,
            receiver: testApp.address
          })
        )
        ).toThrowError('Asset must be unique');

     const key = new AssignedTicketKey ({
          asset: new arc4.Uint64(asset.id)
        })

    expect(contract.assignedTicketlistings(key).exists).toBe(false);

  })

  test('changePriceSuccess', () => {
    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({optedAssetBalances: new Map([[asset.id, 0]])});
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address,
        sender: seller
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
          assetAmount:1,
          assetReceiver: app.address,
          xferAsset: asset
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    );
    contract.changePrice(
      asset,
      new arc4.Uint64(1)
    );
  })

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    const value = contract.assignedTicketlistings(key).value
    //assert

    expect(value.owner.native===seller).toEqual(true);
    expect(value.unitaryPrice.asUint64()).toEqual(new arc4.Uint64(1).asUint64() );

    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().assetAmount).
        toEqual(0);
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().xferAsset).
        toEqual(asset); //il mbr
   
    expect(ctx.txn.lastGroup.getItxnGroup().getAssetTransferInnerTxn().assetReceiver===app.address).
        toEqual(true); //al contratto

  });

  test('changePriceNegativePriceFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
  const seller = ctx.any.account({optedAssetBalances: new Map([[asset.id, 0]])});
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    contract.newListing(
      ctx.any.txn.assetTransfer({
          assetAmount:1,
          assetReceiver: app.address,
          xferAsset: asset
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    );
    

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    expect(() => contract.changePrice(
      asset,
      new arc4.Uint64(0)
    )).toThrowError('Price must be positive');

    const value = contract.assignedTicketlistings(key).value

    expect(value.owner.native===sender).toEqual(true);
    expect(value.unitaryPrice.asUint64()).toEqual(price.asUint64() );

  })  

    test('changePriceWrongCallerFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({optedAssetBalances: new Map([[asset.id, 0]])});
    const other = ctx.any.account();
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    contract.newListing(
      ctx.any.txn.assetTransfer({
          assetAmount:1,
          assetSender: seller,
          assetReceiver: app.address,
          xferAsset: asset
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    );
    

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: other})]).
    execute( () => {
      expect(() => contract.changePrice(
        asset,
        new arc4.Uint64(1)
      )).toThrowError('Only the owner of this listing can change its price')
    });

    const value = contract.assignedTicketlistings(key).value

    expect(value.owner.native===sender).toEqual(true);
    expect(value.unitaryPrice.asUint64()).toEqual(price.asUint64()); //method fails no price doesn't change

  })

  test('buySuccess', () => {
    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});

    expect(buyer.balance).toBe(2_000_000);
    expect(asset.balance(seller)).toEqual(new arc4.Uint64(1).asUint64());
    expect(asset.balance(buyer)).toEqual(new arc4.Uint64(0).asUint64());
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    )
  })

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: buyer})]).
    execute(() => {
      contract.buy(
        asset, 
        ctx.any.txn.payment({
          amount: price.asUint64(),
          receiver: seller,
          sender: buyer
        })
      )
    })

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

   
    
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().xferAsset).
        toEqual(asset); //asset
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().assetReceiver===buyer).
        toEqual(true); //al compratore
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().assetSender===app.address).
        toEqual(true); //dal venditore

    expect(contract.assignedTicketlistings(key).exists).toBe(false);

    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().amount).
        toEqual(listingMbr); //il listing mbr
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().receiver===seller).
        toEqual(true); //ridato al venditore 
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().sender===app.address).
        toEqual(true); //dal contratto
});

  test('buyWithChangeSuccess', () => {
    
     const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});

    expect(buyer.balance).toBe(2_000_000);
    expect(asset.balance(seller)).toEqual(new arc4.Uint64(1).asUint64());
    expect(asset.balance(buyer)).toEqual(new arc4.Uint64(0).asUint64());
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    )
  })

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: buyer})]).
    execute(() => {
      contract.buy(
        asset, 
        ctx.any.txn.payment({
          amount: price.asUint64() + 250,
          receiver: seller,
          sender: buyer
        })
      )
    })

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    expect(contract.assignedTicketlistings(key).exists).toBe(false);

   
       

    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().xferAsset).
        toEqual(asset); //l'asset
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().assetAmount).
        toEqual(1); //asset unico
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().assetReceiver===buyer).
        toEqual(true); //dato al compratore
    expect(ctx.txn.lastGroup.getItxnGroup(0).getAssetTransferInnerTxn().assetSender===app.address).
        toEqual(true); //dal venditore

    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().amount).
        toEqual(new arc4.Uint64(250).asUint64()); //il resto
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().receiver===buyer).
        toEqual(true); //dato al compratore
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().sender===seller).
        toEqual(true); //dal venditore

    expect(ctx.txn.lastGroup.getItxnGroup(2).getPaymentInnerTxn().amount).
        toEqual(listingMbr); //il listing mbr
    expect(ctx.txn.lastGroup.getItxnGroup(2).getPaymentInnerTxn().receiver===seller).
        toEqual(true); //ridato al venditore
    expect(ctx.txn.lastGroup.getItxnGroup(2).getPaymentInnerTxn().sender===app.address).
        toEqual(true); //dal contratto
    
    expect(contract.assignedTicketlistings(key).exists).toBe(false);
   
    
    const payment = ctx.txn.lastGroup.getItxnGroup().getPaymentInnerTxn();
    expect(payment.amount).toEqual(listingMbr);
    expect(payment.receiver===seller).toEqual(true);
        

  });

  test('buyInsufficientPaymentFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});

    expect(buyer.balance).toBe(2_000_000);
    expect(asset.balance(seller)).toEqual(new arc4.Uint64(1).asUint64());
    expect(asset.balance(buyer)).toEqual(new arc4.Uint64(0).asUint64());
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetSender: seller,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        sender: seller,
        receiver: app.address
      })
    )
  });

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: buyer})]).
    execute(() => {
      expect(() => contract.buy(
        asset,
        ctx.any.txn.payment({
          sender: buyer,
          receiver: seller, 
          amount: price.asUint64() - 1
        })
      )
    ).toThrowError('Insufficient payment');

  });
    //test
    const key = new AssignedTicketKey({
      asset:new arc4.Uint64(asset.id)
    });

   
    expect(contract.assignedTicketlistings(key).exists).toBe(true); 
    //listing still exists, purchase didn't happen
    //expect(asset.balance(seller)).toEqual(new arc4.Uint64(0).asUint64()); //listing was created
    //expect(asset.balance(buyer)).toEqual(new arc4.Uint64(0).asUint64()); //but purchase didn't happen
    
    const value = contract.assignedTicketlistings(key).value;
    expect(value.owner.native===seller).toEqual(true);
    expect(value.unitaryPrice.asUint64()).toEqual(price.asUint64());

  })

   test('buyWrongPaymentReceiverFail', () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 0]])});
    const other = ctx.any.account();

    expect(buyer.balance).toBe(2_000_000);
    expect(asset.balance(seller)).toEqual(new arc4.Uint64(1).asUint64());
    expect(asset.balance(buyer)).toEqual(new arc4.Uint64(0).asUint64());
    
    const price = new arc4.Uint64(1_234);
    
    const app = ctx.ledger.getApplicationForContract(contract);

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetSender: seller,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        sender: seller,
        receiver: app.address
      })
    )
  });

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: buyer})]).
    execute(() => {
      expect(() => contract.buy(
        asset,
        ctx.any.txn.payment({
          sender: buyer,
          receiver: other, 
          amount: price.asUint64()
        })
      )
    ).toThrowError('Pay receiver must be owner of the listing');

  });
    //test
    const key = new AssignedTicketKey({
      asset:new arc4.Uint64(asset.id)
    });

   
    expect(contract.assignedTicketlistings(key).exists).toBe(true); 
    //listing still exists, purchase didn't happen

    
    const value = contract.assignedTicketlistings(key).value;
    expect(value.owner.native===seller).toEqual(true);
    expect(value.unitaryPrice.asUint64()).toEqual(price.asUint64());

  })

  test('withdrawSuccess', async () => {
    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    console.log('seller opted in: %b', appOptedIn(seller, app));

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({sender: seller,appId: contract})]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address,
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    )

  })
   
  ctx.txn.createScope([ctx.any.txn.applicationCall({sender: seller,appId: contract})]).
    execute(() => {
       contract.withdrawAsset(
      asset
    )

  })

    
  
  //assert
 
  expect(contract.assignedTicketlistings(key).exists).toBe(false);


  

    

});

  test('withdrawFailNoListingFail', () => {

        const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    console.log('seller opted in: %b', appOptedIn(seller, app));

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    //act
  
  //no listing created

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
  execute(() => {
    expect(() => {
      contract.withdrawAsset(
        asset
      )
    }).toThrowError('No listing exists for given asset')
  })
  //assert
 
    expect(contract.assignedTicketlistings(key).exists).toBe(false);
  })

  test('withdrawWrongCallerFail', () => {

        const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const other = ctx.any.account();

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    console.log('seller opted in: %b', appOptedIn(seller, app));

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    //act
    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => {
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address
      })
    )
  });


 

  ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: other})]).
  execute(() => 
    expect(() => { 
      contract.withdrawAsset(
        asset
      )
    }).toThrowError('Only owner can withdraw assets')
  );
  //assert
 
  expect(contract.assignedTicketlistings(key).exists).toBe(true); 
  //listing was created but withdraw failed

  });



test('withdrawAssetSuccess', async () => {

   const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const asset1 = ctx.any.asset();
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset1.id, 1]])});

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => {
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address,
        sender: seller
      })
    )
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetSender: seller,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address,
        sender: seller
      })
    ),
    contract.withdrawAsset(asset)
  });

  const key = new AssignedTicketKey({
    asset: new arc4.Uint64(asset.id)
  });

  expect(contract.assignedTicketlistings(key).exists).toBe(false);


     expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().amount).
        toEqual(listingMbr); //il listing mbr
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().receiver===seller).
        toEqual(true); //ridato al venditore
    expect(ctx.txn.lastGroup.getItxnGroup(1).getPaymentInnerTxn().sender===app.address).
        toEqual(true); //dal contratto

    //TODO. check di asset restituito

})
//'No listing exists for given asset'
test('withdrawShouldFailIfListingDoesNotExist', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const asset1 = ctx.any.asset();
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset1.id, 1]])});

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => expect(() => { 
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address,
        sender: seller
      })
    ),
    contract.withdrawAsset(asset)
  })).toThrowError('No listing exists for given asset');

  const key = new AssignedTicketKey({
    asset: new arc4.Uint64(asset.id)
  });

  expect(contract.assignedTicketlistings(key).exists).toBe(false);


})

//'Only owner can withdraw assets'
test('withdrawShouldFailIfCallerIsNotOwner', async () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});
    const asset1 = ctx.any.asset();
    const seller = ctx.any.account({balance: 2_000_000, optedAssetBalances: new Map([[asset.id, 1]])});
    const buyer = ctx.any.account({balance: 2_000_000, optedAssetBalances:   new Map([[asset1.id, 1]])});
    const other = ctx.any.account();

    const app = ctx.ledger.getApplicationForContract(contract);

    const price = new arc4.Uint64(1_234);

    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => { 
    contract.optInToAsset(
      asset,
      ctx.any.txn.payment({
        amount: optInMbr,
        receiver: app.address,
        sender: seller
      })
    ),
    contract.newListing(
      ctx.any.txn.assetTransfer({
        xferAsset: asset,
        assetSender: seller,
        assetReceiver: app.address,
        assetAmount: 1
      }),
      price,
      ctx.any.txn.payment({
        amount: listingMbr,
        receiver: app.address,
        sender: seller
      })
    )
  })

  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: other,
      appId: contract
    })]).
    execute(() => expect(() => {
      contract.withdrawAsset(asset)
    })).toThrowError('Only owner can withdraw assets')

  const key = new AssignedTicketKey({
    asset: new arc4.Uint64(asset.id)
  });

  expect(contract.assignedTicketlistings(key).exists).toBe(true);

})*/


test('optInSuccess', async () => {

    const contract = ctx.contract.create(TicketingPlatform);
    const asset = ctx.any.asset({decimals: TEST_DECIMALS});
    const seller = ctx.any.account({balance: 2_000_000});

    const app = ctx.ledger.getApplicationForContract(contract);

    ctx.txn.createScope([ctx.any.txn.applicationCall({appId: contract, sender: seller})]).
      execute(() => {
        contract.optInToAsset(asset,
          ctx.any.txn.payment({
            sender: seller,
            amount: optInMbr,
            receiver: app.address
          })
        )
      })
    
      expect(contract.boxExists(asset)===false).toBe(true);
})

test('optInFailsWithWrongPayReceiver', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr();

  

    await expect (() => contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: seller,
          sender: seller
        })
      )
    ).toThrowError("receiver of the payment is not the contract");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('optInFailsWithInsufficientPayment', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr();

  

    await expect (() => contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance - 1,
         receiver: app.address,
          sender: seller
        })
      )
    ).toThrowError("minimum balance requirement for opt in is not met");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('NewListingSuccess', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);

  const listingMbr = contract.listingBoxMbr();
  
  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => { 
      contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
      contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
})

test('NewListingFailsIfListingAlreadyExists', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr();

  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).
    execute(() => { 
      contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
      contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )

    });

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          new arc4.Uint64(7890),
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )).toThrowError("Listing for asset already exists");

    
   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
})

test('NewListingFailsWithInsuffcientMbrPayment', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr()

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr - 1
        })
      )).toThrowError("Insufficient funds to create listing");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('NewListingFailsWithWrongPaymentReceiver', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr()

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: seller,
            amount: listingMbr
        })
      )).toThrowError("Receiver for payment is not the application");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('NewListingFailsWithFungibleAsset', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 3, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 3]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr()

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 2,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )).toThrowError("Asset must be unique");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('NewListingFailsWithNoAssetTransferred', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr()

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
          receiver: app.address,
          sender: seller
        })
      )

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 0,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )).toThrowError("One asset must be transferred");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('NewListingFailsWithZeroPrice', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  

  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const listingMbr = contract.listingBoxMbr()

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
          receiver: app.address,
          sender: seller
        })
      )

    await expect (() => contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          new arc4.Uint64(0),
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        })
      )).toThrowError("price of ticket cannot be 0");

    
   expect(contract.boxExists(asset)===false).toBe(true);
   
  
})

test('ChangePriceSuccess', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const newPrice = new arc4.Uint64(6_789);

  const listingMbr = contract.listingBoxMbr()

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
    contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
    contract.changePrice(
      asset,
      newPrice
    )
  });

    
   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===newPrice.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
  
})

test('ChangePriceFailsWithZeroPrice', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const newPrice = new arc4.Uint64(6_789);

  const listingMbr = contract.listingBoxMbr()

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => expect (() => { 
    contract.changePrice(
      asset,
      new arc4.Uint64(0)
    )
  }).toThrowError("Price must be positive")
)

    
   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
  
})


test('ChangePriceFailsIfListingDoesNotExist', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const newPrice = new arc4.Uint64(6_789);

  const listingMbr = contract.listingBoxMbr()

  

   expect(contract.boxExists(asset)===false).toBe(true); //il isting non viene creato
   
    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => expect (() => { 
    contract.changePrice(
      asset,
      price
    )
  }).toThrowError("Listing for given asset does not exist")
)

    
   expect(contract.boxExists(asset)===false).toBe(true); //change price non crea il listing
  
  
  
})


test('ChangePriceFailsIfCallerIsNotOwner', async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const other = ctx.any.account();

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  const newPrice = new arc4.Uint64(6_789);

  const listingMbr = contract.listingBoxMbr()

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
    contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);
  
    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: other, //il chiamante non è seller
      appId: contract
    })]).execute(() => expect (() => { 
    contract.changePrice(
      asset,
      newPrice
    )
  }).toThrowError("Only the owner of this listing can change its price")
)

    
   expect(contract.boxExists(asset)===true).toBe(true); 
   expect(contract.price(asset)===price.asUint64()).toBe(true); //il prezzo non è cambiato perchè il cambio è fallito
   expect(contract.owner(asset).native===seller).toBe(true); //il proprietrio resta seller
  
  
})


test("buySuccess", async () => {
  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()


  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);

    ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: buyer,
      appId: contract
    })]).execute(() => { 

      contract.buy(
        asset,
        ctx.any.txn.payment({
          receiver: seller,
          amount: price.asUint64(),
          sender: buyer
        })
      )

    });

  expect(contract.boxExists(asset)===false).toBe(true);


});

test("buyFailsIfAssetNotListed", async () => {

   const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

  
   expect(contract.boxExists(asset)===false).toBe(true);
  
   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: buyer,
      appId: contract
    })]).execute(() => expect (() => { 

      contract.buy(
        asset,
        ctx.any.txn.payment({
          receiver: seller,
          amount: price.asUint64() - 1,
          sender: buyer
        })
      )

    })
  ).toThrow("Listing for given asset does not exist");

    expect(contract.boxExists(asset)===false).toBe(true);
   

});


test("buyFailsWithLowPayment", async () => {

   const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: buyer,
      appId: contract
    })]).execute(() => expect (() => { 

      contract.buy(
        asset,
        ctx.any.txn.payment({
          receiver: seller,
          amount: price.asUint64() - 1,
          sender: buyer
        })
      )

    })
  ).toThrow("Insufficient payment");

    expect(contract.boxExists(asset)===true).toBe(true);
    expect(contract.owner(asset).native===seller).toBe(true);
    expect(contract.price(asset)===price.asUint64()).toBe(true);

});


test("buyFailsWithWrongPaymentReceiver", async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: buyer,
      appId: contract
    })]).execute(() => expect (() => { 

      contract.buy(
        asset,
        ctx.any.txn.payment({
          receiver: buyer,
          amount: price.asUint64(),
          sender: buyer
        })
      )

    })
  ).toThrow("Pay receiver must be owner of the listing");

    expect(contract.boxExists(asset)===true).toBe(true);
    expect(contract.owner(asset).native===seller).toBe(true);
    expect(contract.price(asset)===price.asUint64()).toBe(true);

});


test("withdrawAssetSuccess", async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

  ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 
  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 

      contract.withdrawAsset(
        asset
      )

    });

    expect(contract.boxExists(asset)===false).toBe(true);


});


test("withdrawFailsIfAssetNotListed", async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

   expect(contract.boxExists(asset)===false).toBe(true);

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => expect (() => { 

      contract.withdrawAsset(
        asset
      )

    })
  ).toThrow("No listing exists for given asset");

    expect(contract.boxExists(asset)===false).toBe(true);
    

});


test("withdrawFailsIfCallerIsNotOwner", async () => {

  const contract = ctx.contract.create(TicketingPlatform);
  
  const asset = ctx.any.asset({total: 1, decimals: TEST_DECIMALS});

  const initialSellerBalance = 1_000_000
  const initialBuyerBalance = 2_000_000;

  const seller = ctx.any.account({balance: initialSellerBalance, optedAssetBalances:   new Map([[asset.id, 1]])});
  const buyer = ctx.any.account({balance: initialBuyerBalance, optedAssetBalances: new Map([[asset.id, 0]])});

  const app = ctx.ledger.getApplicationForContract(contract);

  const price = new arc4.Uint64(1_234);
  

  const listingMbr = contract.listingBoxMbr()

   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: seller,
      appId: contract
    })]).execute(() => { 

  contract.optInToAsset(
        asset,
        ctx.any.txn.payment({
          amount: Global.assetOptInMinBalance,
         receiver: app.address,
          sender: seller
        })
      )
   contract.newListing(
          ctx.any.txn.assetTransfer({
            xferAsset: asset,
            assetAmount: 1,
            assetReceiver: app.address,
            assetSender: seller
          }),
          price,
          ctx.any.txn.payment({
            sender: seller,
            receiver: app.address,
            amount: listingMbr
        }),
        
      )
    });

   expect(contract.boxExists(asset)===true).toBe(true);
   expect(contract.price(asset)===price.asUint64()).toBe(true);
   expect(contract.owner(asset).native===seller).toBe(true);



   ctx.txn.createScope([ctx.any.txn.applicationCall({
      sender: buyer, //cil chiamante non è il venditore
      appId: contract
    })]).execute(() => expect (() => { 

      contract.withdrawAsset(
        asset
      )

    })
  ).toThrow("Only owner can withdraw assets");

    expect(contract.boxExists(asset)===true).toBe(true);
    expect(contract.price(asset)===price.asUint64()).toBe(true);
    expect(contract.owner(asset).native===seller).toBe(true);
    

});





})