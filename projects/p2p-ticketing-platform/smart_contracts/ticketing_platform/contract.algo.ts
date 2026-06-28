

import { Account, arc4, assert, Asset, BoxMap, Global, gtxn, itxn, op, Txn, uint64 } from "@algorandfoundation/algorand-typescript"



export class AssignedTicketKey extends arc4.Struct<{
  asset: arc4.Uint64
}> {}
export class AssignedTicketValue extends arc4.Struct<{
  owner: arc4.Address,
  unitaryPrice: arc4.Uint64
}> {}


//necessità di owner per controlli
//Address anzichè Account per sicurezza



export class TicketingPlatform extends arc4.Contract {

  
  assignedTicketlistings = BoxMap<AssignedTicketKey, AssignedTicketValue>({keyPrefix: 'listings'});

  listingBoxMbr(): uint64 {
    return (
      2_500 + (
        4_00 * 48
      )
    )
  } //21_700 mA

  

  

  @arc4.abimethod()
  public balance(): uint64 {
    const [balance, exists] = op.AcctParams.acctBalance(Global.currentApplicationAddress);
    return balance;
  }

 

 //TODO. integrare in newListing
  @arc4.abimethod()
  public optInToAsset(asset: Asset, mbrPay: gtxn.PaymentTxn): void {
   

    //controllo che il contratto non abbia gia' fatto opt-in all'asset desiderato
    assert(!Global.currentApplicationAddress.isOptedIn(asset), 'contract already opted in to asset');

    //il ricevente del pagamento deve essere il contratto
    assert(mbrPay.receiver===Global.currentApplicationAddress, 'receiver of the payment is not the contract');

    //il pagamento deve coprire le spese di opt in
    assert(mbrPay.amount===Global.assetOptInMinBalance, 'minimum balance requirement for opt in is not met')

    //effettua una transazione di opt-in 
    // (asset transfer vuota da contratto a contratto per l'asset desiderato)
    itxn.assetTransfer({
      xferAsset: asset,
      assetReceiver: Global.currentApplicationAddress,
      assetAmount: 0,
      fee: 0
    }).submit();

    
  }

  @arc4.abimethod()
  public newListing(xfer: gtxn.AssetTransferTxn, unitaryPrice: arc4.Uint64, mbrPay: gtxn.PaymentTxn): void {
    
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(xfer.xferAsset.id)
    })

    //non devono esistere altri listing per questo asset
    //se c'è listing c'è stato opt in
    assert(!this.assignedTicketlistings(key).exists, 'Listing for asset already exists');

    //mbr sufficiente: serve mbr per il listing + mbr per opt in
    assert(mbrPay.amount>=this.listingBoxMbr(), 'Insufficient funds to create listing')

    //il ricevente della transazione deve essere il contratto
    //è possibile comporre una transazione che rispetti gli altri campi ma sia destinata ad altri account
    assert(Global.currentApplicationId.address===mbrPay.receiver, 'Receiver for payment is not the application');

    //controllo unicità dell'asset dai dati di configurazione
    assert(xfer.xferAsset.total=== 1, 'Asset must be unique');

    //controllo che la transazione non trasferisca 0 asset
    assert(xfer.assetAmount===1, 'One asset must be transferred');

    //i biglietti non possono essere gratis
    assert(unitaryPrice.asUint64() > 0, "price of ticket cannot be 0")

    
  
    //creare il box  
    // per l'asset dato  con il prezzo dato
    // Il proprieatario del listing e' il chiamante del metodo
    this.assignedTicketlistings(key).value = new AssignedTicketValue({
      owner: new arc4.Address(Txn.sender), //usare sender di assetTransfer
      unitaryPrice: unitaryPrice
    })

  }



    //cambiare il prezzo di un listing
  @arc4.abimethod()
  public changePrice(asset: Asset, newPrice: arc4.Uint64): void {

    //il nuovo prezzo non puo' essere 0
    assert(newPrice.asUint64() > 0, 'Price must be positive');

    //il prezzo puo' essere cambiato solo dal proprietario dell'asset
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })

    //controlla che il listing esista
    assert(this.assignedTicketlistings(key).exists===true, 'Listing for given asset does not exist');

    const listing = this.assignedTicketlistings(key);

    //controllo che il chiamante sia il proprietario del listing (e quindi dell'asset)
    assert(listing.value.owner.native === Txn.sender, 'Only the owner of this listing can change its price');

    //assegnato box con nuovo prezzo
    this.assignedTicketlistings(key).value = new AssignedTicketValue({
      owner: new arc4.Address(Txn.sender),
      unitaryPrice: newPrice //sovrascrizione prezzo
    });

    //se nessun listing per questo asset e per questo utente esiste, il metodo fallisce 

  }

  
  



  //compra l'asset dato
  @arc4.abimethod()
  public buy(asset: Asset, buyPay: gtxn.PaymentTxn): void {

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    
    //verifica che un listing per l'asset esista
    assert(this.assignedTicketlistings(key).exists, 'Listing for given asset does not exist');


    //estraggo prezzo attuale e proprietario dell'asset
    const owner = this.assignedTicketlistings(key).value.owner;
    const price = this.assignedTicketlistings(key).value.unitaryPrice;

    //verifica che il pagamento copra il prezzo del biglietto
    assert(buyPay.amount >= price.asUint64(), 'Insufficient payment');
    //il destinatario e' il proprietario dell'asset
    assert(buyPay.receiver === owner.native, 'Pay receiver must be owner of the listing');

    
    
    itxn.assetTransfer({
      xferAsset: asset,
      assetSender: Global.currentApplicationAddress,
      assetReceiver: Txn.sender,
      assetAmount: 1,
      fee: 0
    }).submit()

    

   
    //eliminazione box dai listing
    this.assignedTicketlistings(key).delete();

     //TODO. opt out
     itxn.assetTransfer({
      xferAsset: asset,
      assetAmount: 0,
      assetReceiver: Global.currentApplicationAddress,
      assetCloseTo: owner.native,
      fee:0
    }).submit()

    

  
    

     //TODO. recupero mbr opt in e listing
     itxn.payment({
      sender: Global.currentApplicationAddress,
      receiver: owner.native,
      amount: Global.assetOptInMinBalance + this.listingBoxMbr(),
      fee: 0
     }).submit()

    





  }



  

  @arc4.abimethod()
  public withdrawAsset(asset: Asset):void {

    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id),
    })

    //assicurarsi che l'asset esista tra i listing 
    assert(this.assignedTicketlistings(key).exists, 'No listing exists for given asset');

    const owner = this.assignedTicketlistings(key).value.owner.native;

    //assicuarsi che owner sia il chiamante
    assert(Txn.sender===owner, 'Only owner can withdraw assets');

    //eliminazione box 
    this.assignedTicketlistings(key).delete();

    //recupero mbr listing 
    itxn.payment({
      sender: Global.currentApplicationAddress,
      receiver: owner,
      amount: this.listingBoxMbr() + Global.assetOptInMinBalance,
      fee:0
    }).submit()

    

    itxn.assetTransfer({
      xferAsset: asset,
      assetAmount: 1,
      assetReceiver: Global.currentApplicationAddress,
      assetCloseTo: owner,
      fee:0
    }).submit()

  }

 
     
  public isOptedInTo(asset: Asset): boolean {
    return Global.currentApplicationAddress.isOptedIn(asset);
  }

  

  public price(asset: Asset): uint64 {
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    assert(this.assignedTicketlistings(key).exists, "no listing for given asset")
    return this.assignedTicketlistings(key).value.unitaryPrice.asUint64();
  }

  public owner(asset: Asset): arc4.Address {
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    assert(this.assignedTicketlistings(key).exists, "no listing for given asset")
    return this.assignedTicketlistings(key).value.owner;
  }

  public boxExists(asset: Asset): boolean {
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    return this.assignedTicketlistings(key).exists
  }

  public listing(asset: Asset): AssignedTicketValue {
    const key = new AssignedTicketKey({
      asset: new arc4.Uint64(asset.id)
    })
    return this.assignedTicketlistings(key).value
  }
 
  

  

}


  


