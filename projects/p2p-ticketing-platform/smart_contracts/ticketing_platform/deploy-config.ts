import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { TicketingPlatformFactory } from '../artifacts/ticketing_platform/TicketingPlatformClient'
import algosdk, { Address } from 'algosdk'

// Below is a showcase of various deployment options you can use in TypeScript Client
export async function deploy(): Promise<Address> {
  console.log('=== Deploying TicketingPlatform ===')

  const algorand = AlgorandClient.fromEnvironment()
  const deployer = await algorand.account.fromEnvironment('DEPLOYER')

  const factory = algorand.client.getTypedAppFactory(TicketingPlatformFactory, {
    defaultSender: deployer.addr,
  })

  const { appClient, result } = await factory.deploy({ onUpdate: 'append', onSchemaBreak: 'append' })

  // If app was just created fund the app account
  if (['create', 'replace'].includes(result.operationPerformed)) {
    await algorand.send.payment({
      amount: (1).algo(),
      sender: deployer.addr,
      receiver: appClient.appAddress,
    })
  }
 
  return appClient.appAddress;
  console.log('Deployed TicketingPlatform with app id', appClient.appId);
  console.log('Deployer mnemonic:', algosdk.secretKeyToMnemonic(deployer.account.sk));
}
